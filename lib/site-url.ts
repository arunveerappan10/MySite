import "server-only";

/**
 * The site's public address, e.g. "https://example.vercel.app", with no trailing slash.
 * Used for canonical URLs, link previews, the sitemap, robots.txt and links in emails —
 * all server-side, so it needs no NEXT_PUBLIC_ prefix.
 *
 * SITE_URL is the setting to use. NEXT_PUBLIC_SITE_URL is still read as a fallback so an
 * existing deployment keeps working until SITE_URL is added. Vercel flags public-prefixed
 * variables, and only offers "Secret" for them on some teams, which is why the
 * unprefixed name exists.
 */
export function getSiteUrl(): string {
  const raw = process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL;
  if (!raw) {
    throw new Error("SITE_URL is not set — see .env.example / SETUP.md");
  }
  return raw.trim().replace(/\/+$/, "");
}
