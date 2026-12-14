import { cache } from "react";
import { logger } from "@/lib/logger";
import { createClient } from "@/lib/supabase/server";
import type { VolunteeringEntryRow } from "@/lib/types";

export const getVolunteeringEntries = cache(async (): Promise<VolunteeringEntryRow[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("volunteering_entries")
    .select("*")
    .eq("is_published", true)
    .order("position", { ascending: true });

  if (error) {
    logger.error("Failed to load volunteering entries", { error: error.message });
    throw new Error("Unable to load volunteering");
  }

  return (data ?? []) as VolunteeringEntryRow[];
});

export const getAllVolunteeringEntriesForAdmin = cache(async (): Promise<VolunteeringEntryRow[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("volunteering_entries")
    .select("*")
    .order("position", { ascending: true });

  if (error) {
    logger.error("Failed to load volunteering entries (admin)", { error: error.message });
    throw new Error("Unable to load volunteering");
  }

  return (data ?? []) as VolunteeringEntryRow[];
});

export const getVolunteeringEntryByIdForAdmin = cache(
  async (id: string): Promise<VolunteeringEntryRow | null> => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("volunteering_entries")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      logger.error("Failed to load volunteering entry", { error: error.message, id });
      throw new Error("Unable to load volunteering entry");
    }

    return data as VolunteeringEntryRow | null;
  },
);
