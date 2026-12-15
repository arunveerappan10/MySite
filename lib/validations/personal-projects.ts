import { z } from "zod";
import { PROJECT_TYPES } from "@/lib/constants";
import { optionalTextSchema, optionalUrlSchema } from "./common";

export const MAX_PROJECT_PHOTOS = 30;

/** Lowercase words joined by single hyphens — mirrors personal_projects_slug_format. */
export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** "MediTrack: AI Triage!" -> "meditrack-ai-triage". */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
}

export const personalProjectSchema = z.object({
  title: z.string().trim().min(1, "Required").max(120),
  slug: z
    .string()
    .trim()
    .min(1, "Required")
    .max(80)
    .regex(SLUG_PATTERN, "Use lowercase letters, numbers and single hyphens, e.g. meditrack-ai"),
  project_type: z.enum(PROJECT_TYPES),
  date_label: z.string().trim().min(1, "Required").max(60),
  summary: z.string().trim().min(1, "Required").max(200),
  description: z.string().trim().min(1, "Required").max(5000),
  tech_stack: z
    .array(z.string().trim().min(1, "Remove empty rows").max(40))
    .min(1, "Add at least one technology")
    .max(20, "Up to 20 items"),
  event_name: optionalTextSchema(120),
  result: optionalTextSchema(80),
  team_role: optionalTextSchema(120),
  features: z.array(z.string().trim().min(1, "Remove empty rows").max(300)).max(10, "Up to 10 features"),
  image_url: z.string().url().nullable(),
  photos: z.array(z.string().url()).max(MAX_PROJECT_PHOTOS, `Up to ${MAX_PROJECT_PHOTOS} photos`),
  photos_locked: z.boolean(),
  github_url: optionalUrlSchema,
  demo_url: optionalUrlSchema,
  video_url: optionalUrlSchema,
  submission_url: optionalUrlSchema,
});

export type PersonalProjectInput = z.infer<typeof personalProjectSchema>;
