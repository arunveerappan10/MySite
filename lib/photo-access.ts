import "server-only";
import { createHash, randomInt } from "node:crypto";
import { cookies } from "next/headers";
import { STORAGE_BUCKETS } from "@/lib/constants";
import { logger } from "@/lib/logger";
import { parseStorageUrl } from "@/lib/storage-utils";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import {
  ACCESS_CODE_ALPHABET,
  ACCESS_CODE_LENGTH,
  normalizeAccessCode,
} from "@/lib/validations/photo-access";

/** Holds the visitor's code itself, httpOnly, so revoking the code in /admin locks them
 * out on their very next gallery open — nothing is cached beside the database row. */
export const PHOTO_ACCESS_COOKIE = "photo_access";

/** How long a signed photo URL works. Long enough to browse a gallery; the gallery asks
 * again on every open, so nothing depends on it lasting. */
const SIGNED_URL_SECONDS = 60 * 60;

export function generateAccessCode(): string {
  let code = "";
  for (let i = 0; i < ACCESS_CODE_LENGTH; i++) {
    code += ACCESS_CODE_ALPHABET[randomInt(ACCESS_CODE_ALPHABET.length)];
  }
  return code;
}

/** Codes are random and long, so a plain SHA-256 is enough: there is no dictionary to
 * try against it, unlike a password. */
export function hashAccessCode(code: string): string {
  return createHash("sha256").update(normalizeAccessCode(code)).digest("hex");
}

/** The code's row when it exists, has not expired and was not revoked. */
export async function findActiveCode(code: string): Promise<{ id: string; expires_at: string } | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("photo_access_codes")
    .select("id, expires_at")
    .eq("code_hash", hashAccessCode(code))
    .is("revoked_at", null)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  if (error) {
    logger.error("Failed to look up photo access code", { error: error.message });
    return null;
  }
  return data;
}

/** Signed in as the site's admin — who can always see their own photos. */
async function isAdminVisitor(): Promise<boolean> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;
  const { data } = await supabase.from("admin_users").select("id").eq("id", user.id).maybeSingle();
  return data !== null;
}

/**
 * Whether this visitor may open locked galleries: the admin, or someone whose cookie
 * holds a live code. A cookie whose code has expired or been revoked is cleared, and
 * reported, so the visitor is told why they are asked again.
 */
export async function checkPhotoAccess(): Promise<{ allowed: boolean; codeEnded: boolean }> {
  const cookieStore = await cookies();
  const code = cookieStore.get(PHOTO_ACCESS_COOKIE)?.value;

  if (code) {
    const active = await findActiveCode(code);
    if (active) {
      const supabase = createAdminClient();
      const { error } = await supabase
        .from("photo_access_codes")
        .update({ last_used_at: new Date().toISOString() })
        .eq("id", active.id);
      if (error) logger.warn("Failed to record photo code use", { error: error.message });
      return { allowed: true, codeEnded: false };
    }
    cookieStore.delete(PHOTO_ACCESS_COOKIE);
  }

  if (await isAdminVisitor()) return { allowed: true, codeEnded: false };
  return { allowed: false, codeEnded: Boolean(code) };
}

/** Stores an accepted code for as long as it works. */
export async function rememberAccessCode(code: string, expiresAt: string) {
  const cookieStore = await cookies();
  cookieStore.set(PHOTO_ACCESS_COOKIE, normalizeAccessCode(code), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(expiresAt),
  });
}

/**
 * Turns stored gallery addresses into URLs a browser can load, in the same order.
 * private-photos objects get short-lived signed URLs; photos still in the public media
 * bucket (uploaded before private-photos existed) are returned as they are.
 */
export async function signGalleryPhotos(urls: string[]): Promise<string[]> {
  const privatePaths = urls
    .map((url) => parseStorageUrl(url))
    .filter((parsed) => parsed?.bucket === STORAGE_BUCKETS.privatePhotos)
    .map((parsed) => parsed!.path);

  const signedByPath = new Map<string, string>();
  if (privatePaths.length > 0) {
    const supabase = createAdminClient();
    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKETS.privatePhotos)
      .createSignedUrls(privatePaths, SIGNED_URL_SECONDS);
    if (error) throw new Error(`Failed to sign gallery photos: ${error.message}`);
    for (const item of data) {
      if (item.path && item.signedUrl) signedByPath.set(item.path, item.signedUrl);
    }
  }

  return urls.flatMap((url) => {
    const parsed = parseStorageUrl(url);
    if (parsed?.bucket !== STORAGE_BUCKETS.privatePhotos) return [url];
    const signed = signedByPath.get(parsed.path);
    return signed ? [signed] : [];
  });
}
