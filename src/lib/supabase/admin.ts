import { createClient } from "@supabase/supabase-js";
import { getSupabaseAdminEnv } from "@/lib/supabase/env";

/**
 * Privileged server-only Supabase client (service_role).
 * Bypasses RLS: use ONLY for verified webhook ingestion, background jobs, or audited admin ops.
 */
export function createSupabaseAdminClient() {
  const { url, serviceRoleKey } = getSupabaseAdminEnv();
  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
