import { cache } from "react";
import { logger } from "@/lib/logger";
import { createClient } from "@/lib/supabase/server";
import type { PersonalProjectRow } from "@/lib/types";

export const getPersonalProjects = cache(async (): Promise<PersonalProjectRow[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("personal_projects")
    .select("*")
    .eq("is_published", true)
    .order("position", { ascending: true });

  if (error) {
    logger.error("Failed to load personal projects", { error: error.message });
    throw new Error("Unable to load projects");
  }

  return (data ?? []) as PersonalProjectRow[];
});

/** A published project by its URL name, for /projects/<slug>. */
export const getPersonalProjectBySlug = cache(
  async (slug: string): Promise<PersonalProjectRow | null> => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("personal_projects")
      .select("*")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle();

    if (error) {
      logger.error("Failed to load personal project", { error: error.message, slug });
      throw new Error("Unable to load project");
    }

    return data as PersonalProjectRow | null;
  },
);

export const getAllPersonalProjectsForAdmin = cache(async (): Promise<PersonalProjectRow[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("personal_projects")
    .select("*")
    .order("position", { ascending: true });

  if (error) {
    logger.error("Failed to load personal projects (admin)", { error: error.message });
    throw new Error("Unable to load projects");
  }

  return (data ?? []) as PersonalProjectRow[];
});

export const getPersonalProjectByIdForAdmin = cache(
  async (id: string): Promise<PersonalProjectRow | null> => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("personal_projects")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      logger.error("Failed to load personal project", { error: error.message, id });
      throw new Error("Unable to load project");
    }

    return data as PersonalProjectRow | null;
  },
);
