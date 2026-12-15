import "server-only";

/** The visitor's IP as Vercel's proxy reports it, for hashing into rate-limit keys. */
export function getClientIp(headersList: Headers): string {
  const forwarded = headersList.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return headersList.get("x-real-ip") ?? "unknown";
}
