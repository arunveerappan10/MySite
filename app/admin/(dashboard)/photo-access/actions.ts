"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { STORAGE_BUCKETS } from "@/lib/constants";
import { sendPhotoAccessCodeEmail } from "@/lib/email/send-photo-access-emails";
import { logger } from "@/lib/logger";
import { generateAccessCode, hashAccessCode } from "@/lib/photo-access";
import { getProfile } from "@/lib/queries/profile";
import { parseStorageUrl } from "@/lib/storage-utils";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import {
  approveRequestSchema,
  createAccessCodeSchema,
  type CreateAccessCodeInput,
} from "@/lib/validations/photo-access";

const idSchema = z.uuid();
const DAY_MS = 24 * 60 * 60 * 1000;

function revalidatePhotoAccess() {
  revalidatePath("/admin/photo-access");
  revalidatePath("/admin");
}

/** What the admin is shown once: the code itself, and whether it was emailed. */
export type IssuedCode = { success: true; code: string; emailed: boolean; email: string | null };

/**
 * Creates a code and emails it when there is an address. The plain code is returned
 * once, for the admin to read or copy, and only its hash is stored.
 */
async function issueCode(input: {
  label: string;
  email: string | null;
  days: number;
  requestId: string | null;
  pagePath: string | null;
}): Promise<IssuedCode | { error: string }> {
  const code = generateAccessCode();
  const expiresAt = new Date(Date.now() + input.days * DAY_MS).toISOString();

  const supabase = await createClient();
  const { error } = await supabase.from("photo_access_codes").insert({
    request_id: input.requestId,
    label: input.label,
    email: input.email,
    code_hash: hashAccessCode(code),
    expires_at: expiresAt,
  });

  if (error) {
    logger.error("Failed to create photo access code", { error: error.message });
    return { error: "Failed to create the code. Please try again." };
  }

  let emailed = false;
  if (input.email) {
    const profile = await getProfile();
    emailed = await sendPhotoAccessCodeEmail({
      name: input.label,
      email: input.email,
      code,
      expiresAt,
      pagePath: input.pagePath,
      fromName: profile.full_name,
    });
  }

  return { success: true, code, emailed, email: input.email };
}

export async function approvePhotoRequest(id: string, days: number) {
  await requireAdmin();

  const parsedId = idSchema.safeParse(id);
  const parsed = approveRequestSchema.safeParse({ days });
  if (!parsedId.success || !parsed.success) {
    return { error: parsed.error?.issues[0]?.message ?? "Invalid request" };
  }

  const supabase = await createClient();
  const { data: request, error: loadError } = await supabase
    .from("photo_access_requests")
    .select("name, email, page_path, status")
    .eq("id", id)
    .maybeSingle();

  if (loadError || !request) {
    return { error: "That request no longer exists." };
  }
  if (request.status !== "pending") {
    return { error: "That request was already answered." };
  }

  const issued = await issueCode({
    label: request.name,
    email: request.email,
    days: parsed.data.days,
    requestId: id,
    pagePath: request.page_path,
  });
  if ("error" in issued) return issued;

  const { error } = await supabase
    .from("photo_access_requests")
    .update({ status: "approved", decided_at: new Date().toISOString() })
    .eq("id", id);
  if (error) logger.error("Failed to mark photo request approved", { error: error.message, id });

  revalidatePhotoAccess();
  return issued;
}

export async function declinePhotoRequest(id: string) {
  await requireAdmin();
  if (!idSchema.safeParse(id).success) return { error: "Invalid request" };

  const supabase = await createClient();
  const { error } = await supabase
    .from("photo_access_requests")
    .update({ status: "declined", decided_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "pending");

  if (error) {
    logger.error("Failed to decline photo request", { error: error.message, id });
    return { error: "Failed to update. Please try again." };
  }

  revalidatePhotoAccess();
  return { success: true as const };
}

export async function deletePhotoRequest(id: string) {
  await requireAdmin();
  if (!idSchema.safeParse(id).success) return { error: "Invalid request" };

  const supabase = await createClient();
  const { error } = await supabase.from("photo_access_requests").delete().eq("id", id);

  if (error) {
    logger.error("Failed to delete photo request", { error: error.message, id });
    return { error: "Failed to delete. Please try again." };
  }

  revalidatePhotoAccess();
  return { success: true as const };
}

/** A code made without a request — e.g. to put in a job application. */
export async function createPhotoAccessCode(input: CreateAccessCodeInput) {
  await requireAdmin();

  const parsed = createAccessCodeSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const issued = await issueCode({ ...parsed.data, requestId: null, pagePath: null });
  if ("error" in issued) return issued;

  revalidatePhotoAccess();
  return issued;
}

/** Stops a code working at once: the next gallery open by its holder is refused. */
export async function revokePhotoAccessCode(id: string) {
  await requireAdmin();
  if (!idSchema.safeParse(id).success) return { error: "Invalid code" };

  const supabase = await createClient();
  const { error } = await supabase
    .from("photo_access_codes")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", id)
    .is("revoked_at", null);

  if (error) {
    logger.error("Failed to revoke photo access code", { error: error.message, id });
    return { error: "Failed to revoke. Please try again." };
  }

  revalidatePhotoAccess();
  return { success: true as const };
}

export async function deletePhotoAccessCode(id: string) {
  await requireAdmin();
  if (!idSchema.safeParse(id).success) return { error: "Invalid code" };

  const supabase = await createClient();
  const { error } = await supabase.from("photo_access_codes").delete().eq("id", id);

  if (error) {
    logger.error("Failed to delete photo access code", { error: error.message, id });
    return { error: "Failed to delete. Please try again." };
  }

  revalidatePhotoAccess();
  return { success: true as const };
}

const GALLERY_TABLES = ["volunteering_entries", "personal_projects"] as const;

/**
 * Moves gallery photos uploaded before private-photos existed out of the public media
 * bucket, keeping each gallery's order. Per gallery: copy the photos across, save the
 * new addresses, and only then delete the originals — so a failure at any step leaves
 * the gallery pointing at photos that exist, and running it again picks up the rest.
 * Uses the service-role key (behind requireAdmin): a copy across buckets needs rights
 * in both.
 */
export async function movePublicGalleryPhotos() {
  await requireAdmin();

  const supabase = createAdminClient();
  const media = supabase.storage.from(STORAGE_BUCKETS.media);
  const privatePhotos = supabase.storage.from(STORAGE_BUCKETS.privatePhotos);
  let moved = 0;
  let failed = 0;

  for (const table of GALLERY_TABLES) {
    const { data: rows, error } = await supabase.from(table).select("id, photos");
    if (error) {
      logger.error("Failed to load galleries to move", { error: error.message, table });
      return { error: "Failed to read the galleries. Please try again." };
    }

    for (const row of rows ?? []) {
      const photos = (row.photos as string[] | null) ?? [];
      const copied: string[] = [];

      const next: string[] = [];
      for (const url of photos) {
        const parsed = parseStorageUrl(url);
        if (parsed?.bucket !== STORAGE_BUCKETS.media) {
          next.push(url);
          continue;
        }
        const { error: copyError } = await media.copy(parsed.path, parsed.path, {
          destinationBucket: STORAGE_BUCKETS.privatePhotos,
        });
        if (copyError) {
          logger.error("Failed to copy gallery photo", { error: copyError.message, path: parsed.path });
          failed++;
          next.push(url);
          continue;
        }
        copied.push(parsed.path);
        next.push(privatePhotos.getPublicUrl(parsed.path).data.publicUrl);
      }

      if (copied.length === 0) continue;

      const { error: updateError } = await supabase.from(table).update({ photos: next }).eq("id", row.id);
      if (updateError) {
        logger.error("Failed to save moved gallery", { error: updateError.message, table, id: row.id });
        await privatePhotos.remove(copied);
        failed += copied.length;
        continue;
      }

      const { error: removeError } = await media.remove(copied);
      if (removeError) {
        logger.error("Failed to delete moved photos from media", { error: removeError.message, table, id: row.id });
      }
      moved += copied.length;
    }
  }

  revalidatePath("/");
  revalidatePath("/volunteering");
  revalidatePath("/projects/[slug]", "page");
  revalidatePath("/admin/volunteering");
  revalidatePath("/admin/personal-projects");
  revalidatePhotoAccess();
  return { success: true as const, moved, failed };
}
