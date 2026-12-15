import { z } from "zod";
import { PHOTO_CODE_DURATIONS } from "@/lib/constants";

/** Letters and digits that can't be misread for each other: no 0/O, 1/I/L. */
export const ACCESS_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
/** 12 characters from 31 is about 59 bits: far beyond guessing at 10 tries per 10 minutes. */
export const ACCESS_CODE_LENGTH = 12;

/** "abcd efgh-jk mn" -> "ABCDEFGHJKMN": what a visitor types, as the code is stored. */
export function normalizeAccessCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/** "ABCDEFGHJKMN" -> "ABCD-EFGH-JKMN", for reading aloud or pasting into a message. */
export function formatAccessCode(code: string): string {
  return code.match(/.{1,4}/g)?.join("-") ?? code;
}

/** A page on this site, e.g. "/volunteering" — mirrors photo_access_requests_page_path_format. */
const PAGE_PATH = /^\/[A-Za-z0-9/_-]*$/;

export const photoAccessRequestSchema = z.object({
  name: z.string().trim().min(1, "Required").max(120),
  email: z.string().trim().min(1, "Required").max(254).email("Enter a valid email"),
  reason: z.string().trim().min(1, "Tell me briefly who you are and why").max(500),
  page_path: z
    .string()
    .max(200)
    .regex(PAGE_PATH)
    .nullable()
    .catch(null),
  turnstileToken: z.string().min(1, "Verification required"),
});

export type PhotoAccessRequestInput = z.infer<typeof photoAccessRequestSchema>;

export const accessCodeEntrySchema = z
  .string()
  .max(40)
  .transform(normalizeAccessCode)
  .refine((code) => code.length === ACCESS_CODE_LENGTH, "Codes are 12 letters and numbers");

const durationDays = z
  .number()
  .refine(
    (days) => PHOTO_CODE_DURATIONS.some((option) => option.days === days),
    "Pick how long the code works",
  );

export const approveRequestSchema = z.object({
  days: durationDays,
});

export const createAccessCodeSchema = z.object({
  label: z.string().trim().min(1, "Say who the code is for").max(120),
  email: z
    .string()
    .trim()
    .max(254)
    .transform((value) => value || null)
    .pipe(z.email("Enter a valid email").nullable()),
  days: durationDays,
});

export type CreateAccessCodeInput = z.input<typeof createAccessCodeSchema>;
