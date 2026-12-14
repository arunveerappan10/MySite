"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/require-admin";
import { logger } from "@/lib/logger";
import { STORAGE_BUCKETS } from "@/lib/constants";
import { extractStoragePath } from "@/lib/storage-utils";
import { createClient } from "@/lib/supabase/server";
import {
  personalProjectSchema,
  type PersonalProjectInput,
} from "@/lib/validations/personal-projects";

const UNIQUE_VIOLATION = "23505";
const SLUG_TAKEN = "Another project already uses this page address. Change the URL name.";

/** Deletes media-bucket images that are no longer referenced — a replaced cover, photos
 * removed in the form, or everything when the project itself is deleted. */
async function removeDroppedImages(
  supabase: Awaited<ReturnType<typeof createClient>>,
  oldUrls: (string | null)[],
  newUrls: (string | null)[],
) {
  const kept = new Set(newUrls);
  const paths = oldUrls
    .filter((url): url is string => url !== null && !kept.has(url))
    .map((url) => extractStoragePath(url, STORAGE_BUCKETS.media))
    .filter((path): path is string => path !== null);
  if (paths.length > 0) await supabase.storage.from(STORAGE_BUCKETS.media).remove(paths);
}

function revalidateProjectPages() {
  revalidatePath("/");
  revalidatePath("/projects/[slug]", "page");
  revalidatePath("/admin/personal-projects");
}

export async function createPersonalProject(id: string, input: PersonalProjectInput) {
  await requireAdmin();

  const parsed = personalProjectSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { data: maxRow } = await supabase
    .from("personal_projects")
    .select("position")
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  const position = (maxRow?.position ?? 0) + 10;

  const { error } = await supabase.from("personal_projects").insert({ id, ...parsed.data, position });

  if (error) {
    if (error.code === UNIQUE_VIOLATION) return { error: SLUG_TAKEN };
    logger.error("Failed to create personal project", { error: error.message });
    return { error: "Failed to create project. Please try again." };
  }

  revalidateProjectPages();
  return { success: true as const, id };
}

export async function updatePersonalProject(
  id: string,
  input: PersonalProjectInput,
  previousImageUrl: string | null,
  previousPhotos: string[],
) {
  await requireAdmin();

  const parsed = personalProjectSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("personal_projects").update(parsed.data).eq("id", id);

  if (error) {
    if (error.code === UNIQUE_VIOLATION) return { error: SLUG_TAKEN };
    logger.error("Failed to update personal project", { error: error.message, id });
    return { error: "Failed to save changes. Please try again." };
  }

  await removeDroppedImages(
    supabase,
    [previousImageUrl, ...previousPhotos],
    [parsed.data.image_url, ...parsed.data.photos],
  );

  revalidateProjectPages();
  return { success: true as const };
}

export async function deletePersonalProject(id: string) {
  await requireAdmin();

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("personal_projects")
    .select("image_url, photos")
    .eq("id", id)
    .maybeSingle();
  const { error } = await supabase.from("personal_projects").delete().eq("id", id);

  if (error) {
    logger.error("Failed to delete personal project", { error: error.message, id });
    return { error: "Failed to delete. Please try again." };
  }

  await removeDroppedImages(
    supabase,
    [existing?.image_url ?? null, ...((existing?.photos as string[] | undefined) ?? [])],
    [],
  );

  revalidateProjectPages();
  return { success: true as const };
}

export async function togglePersonalProjectPublish(id: string, isPublished: boolean) {
  await requireAdmin();

  const supabase = await createClient();
  const { error } = await supabase
    .from("personal_projects")
    .update({ is_published: isPublished })
    .eq("id", id);

  if (error) {
    logger.error("Failed to toggle personal project publish", { error: error.message, id });
    return { error: "Failed to update. Please try again." };
  }

  revalidateProjectPages();
  return { success: true as const };
}

export async function reorderPersonalProjects(order: { id: string; position: number }[]) {
  await requireAdmin();

  const supabase = await createClient();
  const results = await Promise.all(
    order.map(({ id, position }) =>
      supabase.from("personal_projects").update({ position }).eq("id", id),
    ),
  );

  const failed = results.find((r) => r.error);
  if (failed?.error) {
    logger.error("Failed to reorder personal projects", { error: failed.error.message });
    return { error: "Failed to save order. Please try again." };
  }

  revalidateProjectPages();
  return { success: true as const };
}
