"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { getClientIp } from "@/lib/client-ip";
import {
  GALLERY_SOURCES,
  PHOTO_CODE_RATE_LIMIT,
  PHOTO_REQUEST_RATE_LIMIT,
  type GallerySource,
  type SectionKey,
} from "@/lib/constants";
import { sendPhotoAccessRequestEmail } from "@/lib/email/send-photo-access-emails";
import { hashIp } from "@/lib/hash-ip";
import { logger } from "@/lib/logger";
import { checkPhotoAccess, findActiveCode, rememberAccessCode, signGalleryPhotos } from "@/lib/photo-access";
import { getSections } from "@/lib/queries/sections";
import { checkRateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { verifyTurnstileToken } from "@/lib/turnstile";
import {
  accessCodeEntrySchema,
  photoAccessRequestSchema,
  type PhotoAccessRequestInput,
} from "@/lib/validations/photo-access";

const SOURCES: Record<GallerySource, { table: string; section: SectionKey }> = {
  volunteering: { table: "volunteering_entries", section: "volunteering" },
  project: { table: "personal_projects", section: "personal_projects" },
};

const galleryRefSchema = z.object({
  source: z.enum(GALLERY_SOURCES),
  id: z.uuid(),
});

export type GalleryResult =
  | { status: "ok"; photos: string[] }
  /** codeEnded: the visitor had a code, but it has since expired or been revoked. */
  | { status: "locked"; codeEnded: boolean }
  | { status: "error"; message: string };

/**
 * The browser-loadable photos of one gallery, asked for each time it is opened. The
 * page itself never carries photo addresses, so a locked gallery's photos reach only a
 * visitor this check lets through, as URLs that stop working within the hour.
 */
export async function loadGallery(source: GallerySource, id: string): Promise<GalleryResult> {
  const parsed = galleryRefSchema.safeParse({ source, id });
  if (!parsed.success) return { status: "error", message: "These photos could not be found." };

  const { table, section } = SOURCES[parsed.data.source];
  try {
    const supabase = await createClient();
    const [sections, { data: row, error }] = await Promise.all([
      getSections(),
      supabase
        .from(table)
        .select("photos, photos_locked")
        .eq("id", parsed.data.id)
        .eq("is_published", true)
        .maybeSingle<{ photos: string[]; photos_locked: boolean }>(),
    ]);

    if (error) throw new Error(error.message);
    if (!row || !sections.some((s) => s.key === section)) {
      return { status: "error", message: "These photos could not be found." };
    }

    if (row.photos_locked) {
      const access = await checkPhotoAccess();
      if (!access.allowed) return { status: "locked", codeEnded: access.codeEnded };
    }

    return { status: "ok", photos: await signGalleryPhotos(row.photos ?? []) };
  } catch (error) {
    logger.error("Failed to load gallery", {
      error: error instanceof Error ? error.message : String(error),
      source,
      id,
    });
    return { status: "error", message: "The photos could not be loaded. Please try again." };
  }
}

/** Checks a code a visitor typed and, when it works, remembers it in their browser. */
export async function unlockPhotos(code: string) {
  const parsed = accessCodeEntrySchema.safeParse(code);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Enter the code you were sent" };
  }

  const headersList = await headers();
  const { allowed } = await checkRateLimit(hashIp(getClientIp(headersList)), PHOTO_CODE_RATE_LIMIT);
  if (!allowed) {
    return { error: "Too many tries. Please wait a few minutes and try again." };
  }

  const active = await findActiveCode(parsed.data);
  if (!active) {
    return { error: "That code isn't valid, or it has expired." };
  }

  await rememberAccessCode(parsed.data, active.expires_at);
  return { success: true as const };
}

export async function requestPhotoAccess(input: PhotoAccessRequestInput) {
  const parsed = photoAccessRequestSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const headersList = await headers();
  const ip = getClientIp(headersList);
  const ipHash = hashIp(ip);

  const { allowed } = await checkRateLimit(ipHash, PHOTO_REQUEST_RATE_LIMIT);
  if (!allowed) {
    return { error: "Too many requests sent recently. Please try again later." };
  }

  const verified = await verifyTurnstileToken(parsed.data.turnstileToken, ip);
  if (!verified) {
    return { error: "Verification failed. Please try again." };
  }

  const { name, email, reason, page_path } = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase
    .from("photo_access_requests")
    .insert({ name, email, reason, page_path, ip_hash: ipHash });

  if (error) {
    logger.error("Failed to insert photo access request", { error: error.message });
    return { error: "Something went wrong. Please try again." };
  }

  await sendPhotoAccessRequestEmail({ name, email, reason, pagePath: page_path });
  return { success: true as const };
}
