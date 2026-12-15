import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Service-role client — bypasses Row Level Security entirely. Only lib/rate-limit.ts,
 * lib/photo-access.ts (checking visitors' access codes and signing private photo URLs),
 * the photo-access admin actions (behind requireAdmin) and scripts/create-admin.ts may
 * import this. Never expose it to a request path that echoes its results back to an
 * unauthenticated caller without re-checking admin status or a valid access code.
 */
export function createAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}
