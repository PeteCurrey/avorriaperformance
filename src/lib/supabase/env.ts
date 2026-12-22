export interface SupabaseEnvConfig {
  url: string;
  anonKey: string;
  serviceRoleKey?: string;
}

export function isSupabasePublicConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function isSupabaseAdminConfigured(): boolean {
  return Boolean(
    isSupabasePublicConfigured() && process.env.SUPABASE_SERVICE_ROLE_KEY,
  );
}

export function getSupabasePublicEnv(): SupabaseEnvConfig {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    );
  }
  return { url, anonKey };
}

export function getSupabaseAdminEnv(): Required<SupabaseEnvConfig> {
  if (typeof window !== "undefined") {
    throw new Error("Service-role Supabase credentials must never be accessed in the browser.");
  }
  const { url, anonKey } = getSupabasePublicEnv();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) {
    throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY for privileged server operations.");
  }
  return { url, anonKey, serviceRoleKey };
}

export type PersistenceAdapterMode = "supabase" | "postgres" | "json";

/**
 * Fail-closed production persistence guard.
 * Production MUST use PostgreSQL/Supabase and must NEVER silently fall back to JSON.
 */
export function resolvePersistenceAdapter(
  env: NodeJS.ProcessEnv = process.env,
): PersistenceAdapterMode {
  const requested = env.AVORRIA_PERSISTENCE_ADAPTER as PersistenceAdapterMode | undefined;
  const isProduction = env.NODE_ENV === "production";

  if (isProduction) {
    if (requested === "json") {
      throw new Error(
        "FATAL: AVORRIA_PERSISTENCE_ADAPTER=json is forbidden in production. PostgreSQL/Supabase is mandatory.",
      );
    }
    if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.NEXT_PUBLIC_SUPABASE_ANON_KEY || !env.SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error(
        "FATAL: Production persistence requires NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY. Refusing silent fallback.",
      );
    }
    return requested === "postgres" ? "postgres" : "supabase";
  }

  if (requested === "supabase" || requested === "postgres") {
    return requested;
  }

  return "json";
}
