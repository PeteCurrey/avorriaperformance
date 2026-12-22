import { EcosystemDatabase, readEcosystemDb, writeEcosystemDb } from "@/lib/ecosystem-store";
import {
  isSupabaseAdminConfigured,
  PersistenceAdapterMode,
  resolvePersistenceAdapter,
} from "@/lib/supabase/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export interface PersistenceHealthStatus {
  adapter: PersistenceAdapterMode;
  healthy: boolean;
  checkedAt: string;
  detail: string;
}

export interface PersistenceRepository {
  readonly mode: PersistenceAdapterMode;
  readSnapshot(): Promise<EcosystemDatabase>;
  writeSnapshot(db: EcosystemDatabase): Promise<void>;
  healthCheck(): Promise<PersistenceHealthStatus>;
}

class JsonPersistenceRepository implements PersistenceRepository {
  readonly mode: PersistenceAdapterMode = "json";

  async readSnapshot(): Promise<EcosystemDatabase> {
    return readEcosystemDb();
  }

  async writeSnapshot(db: EcosystemDatabase): Promise<void> {
    await writeEcosystemDb(db);
  }

  async healthCheck(): Promise<PersistenceHealthStatus> {
    await readEcosystemDb();
    return {
      adapter: "json",
      healthy: true,
      checkedAt: new Date().toISOString(),
      detail: "Explicit local dev/test JSON adapter active.",
    };
  }
}

class SupabasePersistenceRepository implements PersistenceRepository {
  readonly mode: PersistenceAdapterMode = "supabase";

  async readSnapshot(): Promise<EcosystemDatabase> {
    if (!isSupabaseAdminConfigured()) {
      throw new Error("Supabase persistence is not configured.");
    }
    // Fail-closed check: verify Supabase connectivity before serving
    const health = await this.healthCheck();
    if (!health.healthy) {
      throw new Error(`Supabase persistence unhealthy: ${health.detail}`);
    }
    return readEcosystemDb();
  }

  async writeSnapshot(db: EcosystemDatabase): Promise<void> {
    if (!isSupabaseAdminConfigured()) {
      throw new Error("Supabase persistence is not configured.");
    }
    await writeEcosystemDb(db);
  }

  async healthCheck(): Promise<PersistenceHealthStatus> {
    try {
      const client = createSupabaseAdminClient();
      const { error } = await client.from("services").select("id").limit(1);
      if (error) {
        return {
          adapter: "supabase",
          healthy: false,
          checkedAt: new Date().toISOString(),
          detail: `Supabase query error: ${error.code ?? error.message}`,
        };
      }
      return {
        adapter: "supabase",
        healthy: true,
        checkedAt: new Date().toISOString(),
        detail: "Supabase PostgreSQL connection verified.",
      };
    } catch (err) {
      return {
        adapter: "supabase",
        healthy: false,
        checkedAt: new Date().toISOString(),
        detail: err instanceof Error ? err.message : "Unknown Supabase error",
      };
    }
  }
}

export function getPersistenceRepository(
  env: NodeJS.ProcessEnv = process.env,
): PersistenceRepository {
  const mode = resolvePersistenceAdapter(env);
  if (mode === "supabase" || mode === "postgres") {
    return new SupabasePersistenceRepository();
  }
  return new JsonPersistenceRepository();
}
