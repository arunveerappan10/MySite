import { cache } from "react";
import { STORAGE_BUCKETS } from "@/lib/constants";
import { logger } from "@/lib/logger";
import { parseStorageUrl } from "@/lib/storage-utils";
import { createClient } from "@/lib/supabase/server";
import type { PhotoAccessCodeRow, PhotoAccessRequestRow } from "@/lib/types";

/** Pending first, then newest first. */
export const getPhotoAccessRequestsForAdmin = cache(async (): Promise<PhotoAccessRequestRow[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("photo_access_requests")
    .select("id, name, email, reason, page_path, status, created_at, decided_at")
    .order("created_at", { ascending: false });

  if (error) {
    logger.error("Failed to load photo access requests", { error: error.message });
    throw new Error("Unable to load photo access requests");
  }

  const rows = (data ?? []) as PhotoAccessRequestRow[];
  return [...rows.filter((r) => r.status === "pending"), ...rows.filter((r) => r.status !== "pending")];
});

/** Every issued code, newest first — without the hash, which never leaves the server. */
export const getPhotoAccessCodesForAdmin = cache(async (): Promise<PhotoAccessCodeRow[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("photo_access_codes")
    .select("id, request_id, label, email, expires_at, revoked_at, last_used_at, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    logger.error("Failed to load photo access codes", { error: error.message });
    throw new Error("Unable to load photo access codes");
  }

  return (data ?? []) as PhotoAccessCodeRow[];
});

export const getPendingPhotoRequestCount = cache(async (): Promise<number> => {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("photo_access_requests")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");

  if (error) {
    logger.error("Failed to count photo access requests", { error: error.message });
    throw new Error("Unable to count photo access requests");
  }

  return count ?? 0;
});

/** Gallery photos still in the public media bucket — uploaded before private-photos
 * existed. Anyone with their address can open them, locked gallery or not. */
export const countPublicGalleryPhotos = cache(async (): Promise<number> => {
  const supabase = await createClient();
  const [volunteering, projects] = await Promise.all([
    supabase.from("volunteering_entries").select("photos"),
    supabase.from("personal_projects").select("photos"),
  ]);

  const error = volunteering.error ?? projects.error;
  if (error) {
    logger.error("Failed to count public gallery photos", { error: error.message });
    throw new Error("Unable to count public gallery photos");
  }

  return [...(volunteering.data ?? []), ...(projects.data ?? [])]
    .flatMap((row) => (row.photos as string[] | null) ?? [])
    .filter((url) => parseStorageUrl(url)?.bucket === STORAGE_BUCKETS.media).length;
});
