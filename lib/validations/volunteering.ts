import { z } from "zod";
import { keyValueSchema, optionalTextSchema, optionalUrlSchema } from "./common";

export const MAX_VOLUNTEERING_PHOTOS = 30;

export const volunteeringEntrySchema = z.object({
  organization: z.string().trim().min(1, "Required").max(120),
  role: z.string().trim().min(1, "Required").max(120),
  cause: z.string().trim().min(1, "Required").max(40),
  period_label: z.string().trim().min(1, "Required").max(60),
  description: z.string().trim().min(1, "Required").max(600),
  location: optionalTextSchema(80),
  highlights: z.array(keyValueSchema).max(4, "Up to 4 impact figures"),
  image_url: z.string().url().nullable(),
  photos: z.array(z.string().url()).max(MAX_VOLUNTEERING_PHOTOS, `Up to ${MAX_VOLUNTEERING_PHOTOS} photos`),
  photos_locked: z.boolean(),
  proof_url: optionalUrlSchema,
  link_url: optionalUrlSchema,
});

export type VolunteeringEntryInput = z.infer<typeof volunteeringEntrySchema>;
