"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/require-admin";
import { logger } from "@/lib/logger";
import { STORAGE_BUCKETS } from "@/lib/constants";
import { extractStoragePath, groupStoragePaths, parseStorageUrl } from "@/lib/storage-utils";
import { createClient } from "@/lib/supabase/server";
import {
  volunteeringEntrySchema,
  type VolunteeringEntryInput,
} from "@/lib/validations/volunteering";

async function removeImageIfReplaced(
  supabase: Awaited<ReturnType<typeof createClient>>,
  oldUrl: string | null,
  newUrl: string | null,
) {
  if (!oldUrl || oldUrl === newUrl) return;
  const path = extractStoragePath(oldUrl, STORAGE_BUCKETS.media);
  if (path) await supabase.storage.from(STORAGE_BUCKETS.media).remove([path]);
}

/** Deletes gallery photos that are no longer in the list — removed in the form, or every
 * photo when the entry itself is deleted. They are in private-photos, or in media if
 * uploaded before that bucket existed. */
async function removeDroppedPhotos(
  supabase: Awaited<ReturnType<typeof createClient>>,
  oldUrls: string[],
  newUrls: string[],
) {
  const kept = new Set(newUrls);
  const dropped = groupStoragePaths(oldUrls.filter((url) => !kept.has(url)));
  for (const [bucket, paths] of dropped) {
    await supabase.storage.from(bucket).remove(paths);
  }
}

/** Proof can be an uploaded file in either bucket, or an external link with nothing to
 * clean up — parseStorageUrl tells the two apart. */
async function removeProofIfReplaced(
  supabase: Awaited<ReturnType<typeof createClient>>,
  oldUrl: string | null,
  newUrl: string | null,
) {
  if (!oldUrl || oldUrl === newUrl) return;
  const parsed = parseStorageUrl(oldUrl);
  if (parsed) await supabase.storage.from(parsed.bucket).remove([parsed.path]);
}

export async function createVolunteeringEntry(id: string, input: VolunteeringEntryInput) {
  await requireAdmin();

  const parsed = volunteeringEntrySchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { data: maxRow } = await supabase
    .from("volunteering_entries")
    .select("position")
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  const position = (maxRow?.position ?? 0) + 10;

  const { error } = await supabase
    .from("volunteering_entries")
    .insert({ id, ...parsed.data, position });

  if (error) {
    logger.error("Failed to create volunteering entry", { error: error.message });
    return { error: "Failed to create entry. Please try again." };
  }

  revalidatePath("/");
  revalidatePath("/admin/volunteering");
  return { success: true as const, id };
}

export async function updateVolunteeringEntry(
  id: string,
  input: VolunteeringEntryInput,
  previousImageUrl: string | null,
  previousProofUrl: string | null,
  previousPhotos: string[],
) {
  await requireAdmin();

  const parsed = volunteeringEntrySchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("volunteering_entries").update(parsed.data).eq("id", id);

  if (error) {
    logger.error("Failed to update volunteering entry", { error: error.message, id });
    return { error: "Failed to save changes. Please try again." };
  }

  await removeImageIfReplaced(supabase, previousImageUrl, parsed.data.image_url);
  await removeProofIfReplaced(supabase, previousProofUrl, parsed.data.proof_url);
  await removeDroppedPhotos(supabase, previousPhotos, parsed.data.photos);

  revalidatePath("/");
  revalidatePath("/admin/volunteering");
  return { success: true as const };
}

export async function deleteVolunteeringEntry(id: string) {
  await requireAdmin();

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("volunteering_entries")
    .select("image_url, proof_url, photos")
    .eq("id", id)
    .maybeSingle();
  const { error } = await supabase.from("volunteering_entries").delete().eq("id", id);

  if (error) {
    logger.error("Failed to delete volunteering entry", { error: error.message, id });
    return { error: "Failed to delete. Please try again." };
  }

  await removeImageIfReplaced(supabase, existing?.image_url ?? null, null);
  await removeProofIfReplaced(supabase, existing?.proof_url ?? null, null);
  await removeDroppedPhotos(supabase, (existing?.photos as string[] | undefined) ?? [], []);

  revalidatePath("/");
  revalidatePath("/admin/volunteering");
  return { success: true as const };
}

export async function toggleVolunteeringEntryPublish(id: string, isPublished: boolean) {
  await requireAdmin();

  const supabase = await createClient();
  const { error } = await supabase
    .from("volunteering_entries")
    .update({ is_published: isPublished })
    .eq("id", id);

  if (error) {
    logger.error("Failed to toggle volunteering entry publish", { error: error.message, id });
    return { error: "Failed to update. Please try again." };
  }

  revalidatePath("/");
  revalidatePath("/admin/volunteering");
  return { success: true as const };
}

export async function reorderVolunteeringEntries(order: { id: string; position: number }[]) {
  await requireAdmin();

  const supabase = await createClient();
  const results = await Promise.all(
    order.map(({ id, position }) =>
      supabase.from("volunteering_entries").update({ position }).eq("id", id),
    ),
  );

  const failed = results.find((r) => r.error);
  if (failed?.error) {
    logger.error("Failed to reorder volunteering entries", { error: failed.error.message });
    return { error: "Failed to save order. Please try again." };
  }

  revalidatePath("/");
  revalidatePath("/admin/volunteering");
  return { success: true as const };
}
