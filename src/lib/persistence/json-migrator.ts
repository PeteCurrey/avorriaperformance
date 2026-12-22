import crypto from "crypto";
import type { EcosystemDatabase } from "@/lib/ecosystem-store";

export interface PostgresExecutor {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>;
}

export interface JsonMigrationReport {
  dryRun: boolean;
  sourceChecksum: string;
  counts: {
    users: number;
    passports: number;
    bookings: number;
    engineeringJobs: number;
    inventoryItems: number;
    events: number;
    eventRegistrations: number;
    fleets: number;
  };
  classification: {
    seedFixtureUsers: number;
    nonSeedUsers: number;
  };
  orphans: string[];
  duplicates: string[];
  importedCount: number;
  errors: string[];
}

const SEED_USER_IDS = new Set([
  "usr-customer-1",
  "usr-customer-2",
  "usr-tech-1",
  "usr-admin-1",
  "usr-fleet-1",
]);

function deterministicUuid(prefix: string, rawId: string): string {
  const hash = crypto.createHash("sha256").update(`${prefix}:${rawId}`).digest("hex");
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

export async function runLegacyJsonMigration(
  db: EcosystemDatabase,
  options: {
    dryRun?: boolean;
    executor?: PostgresExecutor;
    sourceFile?: string;
    executedByUserId?: string;
  } = {},
): Promise<JsonMigrationReport> {
  const dryRun = options.dryRun ?? true;
  const rawJson = JSON.stringify(db);
  const sourceChecksum = crypto.createHash("sha256").update(rawJson).digest("hex");

  const orphans: string[] = [];
  const duplicates: string[] = [];
  const errors: string[] = [];

  const userIds = new Set(db.users.map((u) => u.id));
  const seenEmails = new Set<string>();
  for (const u of db.users) {
    const email = u.email.toLowerCase();
    if (seenEmails.has(email)) duplicates.push(`duplicate_user_email:${email}`);
    seenEmails.add(email);
  }

  const passportIds = new Set<string>();
  for (const p of db.passports) {
    if (passportIds.has(p.passportId)) duplicates.push(`duplicate_passport:${p.passportId}`);
    passportIds.add(p.passportId);
    if (!userIds.has(p.ownerId)) orphans.push(`orphan_passport_owner:${p.passportId}->${p.ownerId}`);
  }

  const eventIds = new Set(db.events.map((e) => e.id));
  for (const r of db.eventRegistrations) {
    if (!eventIds.has(r.eventId)) orphans.push(`orphan_event_reg:${r.id}->${r.eventId}`);
  }

  const seenJobRefs = new Set<string>();
  for (const j of db.engineeringJobs ?? []) {
    if (seenJobRefs.has(j.jobReference)) duplicates.push(`duplicate_job_ref:${j.jobReference}`);
    seenJobRefs.add(j.jobReference);
    if (j.passportId && !passportIds.has(j.passportId)) {
      orphans.push(`orphan_job_passport:${j.jobReference}->${j.passportId}`);
    }
  }

  const seedFixtureUsers = db.users.filter((u) => SEED_USER_IDS.has(u.id)).length;
  const nonSeedUsers = db.users.length - seedFixtureUsers;

  const counts = {
    users: db.users.length,
    passports: db.passports.length,
    bookings: db.bookings.length,
    engineeringJobs: (db.engineeringJobs ?? []).length,
    inventoryItems: (db.inventoryItems ?? []).length,
    events: db.events.length,
    eventRegistrations: db.eventRegistrations.length,
    fleets: db.fleets.length,
  };

  let importedCount = 0;

  if (!dryRun && options.executor) {
    const exec = options.executor;
    try {
      await exec.query("BEGIN");

      for (const u of db.users) {
        const uid = deterministicUuid("user", u.id);
        const mappedRole = u.role;
        await exec.query(
          `INSERT INTO auth.users (id, email) VALUES ($1, $2) ON CONFLICT (id) DO NOTHING`,
          [uid, u.email.toLowerCase()],
        );
        await exec.query(
          `INSERT INTO public.profiles (id, role, full_name, phone)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (id) DO NOTHING`,
          [uid, mappedRole, u.name, u.phone ?? null],
        );
        importedCount++;
      }

      for (const p of db.passports) {
        if (!userIds.has(p.ownerId)) continue;
        const bid = deterministicUuid("bike", p.passportId);
        const ownerUid = deterministicUuid("user", p.ownerId);
        await exec.query(
          `INSERT INTO public.bicycles (id, passport_code, owner_id, bicycle_type, make, model, model_year, frame_size, frame_colour, is_ebike, serial_hash)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
           ON CONFLICT (passport_code) DO NOTHING`,
          [
            bid,
            p.passportId,
            ownerUid,
            p.bicycleType,
            p.make,
            p.model,
            p.year,
            p.frameSize ?? null,
            p.frameColour ?? null,
            Boolean(p.isEbike),
            p.serialNumberHash ?? null,
          ],
        );
        importedCount++;
      }

      for (const item of db.inventoryItems ?? []) {
        const iid = deterministicUuid("inv", item.id);
        await exec.query(
          `INSERT INTO public.inventory_items (id, sku, manufacturer, description, category, cost_price_pence, selling_price_pence, physical_stock, reserved_stock, ordered_stock, reorder_threshold, storage_location)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
           ON CONFLICT (sku) DO NOTHING`,
          [
            iid,
            item.sku,
            item.manufacturer,
            item.description,
            item.category,
            item.costPricePence,
            item.sellingPricePence,
            item.physicalStock,
            item.reservedStock,
            item.orderedStock ?? 0,
            item.reorderThreshold,
            item.storageLocation,
          ],
        );
        importedCount++;
      }

      await exec.query(
        `INSERT INTO public.legacy_import_audit (source_file, source_checksum, dry_run, records_scanned, records_imported, orphans_detected, duplicates_skipped, status, summary)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb)`,
        [
          options.sourceFile ?? "data/runtime/ecosystem.json",
          sourceChecksum,
          false,
          counts.users + counts.passports + counts.inventoryItems,
          importedCount,
          orphans.length,
          duplicates.length,
          "imported",
          JSON.stringify({ counts, classification: { seedFixtureUsers, nonSeedUsers } }),
        ],
      );

      await exec.query("COMMIT");
    } catch (err) {
      await exec.query("ROLLBACK").catch(() => undefined);
      errors.push(err instanceof Error ? err.message : "Legacy JSON import failed");
    }
  }

  return {
    dryRun,
    sourceChecksum,
    counts,
    classification: { seedFixtureUsers, nonSeedUsers },
    orphans,
    duplicates,
    importedCount,
    errors,
  };
}
