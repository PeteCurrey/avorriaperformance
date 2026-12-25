import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { promises as fs } from "fs";
import path from "path";
import { PGlite } from "@electric-sql/pglite";
import { readEcosystemDb } from "@/lib/ecosystem-store";
import { runLegacyJsonMigration } from "@/lib/persistence/json-migrator";
import { resolvePersistenceAdapter } from "@/lib/supabase/env";

let pg: PGlite;

const ADMIN_ID = "11111111-1111-4111-a111-111111111111";
const TECH_ID = "22222222-2222-4222-a222-222222222222";
const CUST_A_ID = "33333333-3333-4333-a333-333333333333";
const CUST_B_ID = "44444444-4444-4444-a444-444444444444";

describe("Directive 011 — Real PostgreSQL Migrations (0001-0010), RLS, Concurrency & Ledger", () => {
  beforeAll(async () => {
    pg = new PGlite();

    // Bootstrap Supabase-compatible auth schema & roles inside isolated PostgreSQL
    await pg.exec(`
      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
          CREATE ROLE authenticated NOLOGIN;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
          CREATE ROLE anon NOLOGIN;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
          CREATE ROLE service_role NOLOGIN BYPASSRLS; -- As Supabase sets it up.
        END IF;
      END $$;

      CREATE SCHEMA IF NOT EXISTS auth;
      CREATE TABLE IF NOT EXISTS auth.users (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        email text UNIQUE NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid
      LANGUAGE sql STABLE
      AS $$
        SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid;
      $$;

      GRANT USAGE ON SCHEMA public, auth TO authenticated, anon;
      GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
      GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
    `);

    // Execute every migration 0001-0010 in chronological order
    const migrationsDir = path.join(process.cwd(), "supabase", "migrations");
    const files = (await fs.readdir(migrationsDir)).filter((f) => f.endsWith(".sql")).sort();
    expect(files.length).toBe(17);

    for (const file of files) {
      const rawSql = await fs.readFile(path.join(migrationsDir, file), "utf8");
      // Postgres 13+ provides gen_random_uuid() natively; strip pgcrypto extension statement for PGlite WASM
      const sql = rawSql.replace(/create extension if not exists "pgcrypto";/gi, "");
      await pg.exec(sql);
    }

    // Grant table permissions to authenticated role for newly created tables
    await pg.exec(`
      GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
      GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
    `);

    // Seed isolated test users & profiles
    await pg.exec(`
      INSERT INTO auth.users (id, email) VALUES
        ('${ADMIN_ID}', 'admin@avorria.test'),
        ('${TECH_ID}', 'tech@avorria.test'),
        ('${CUST_A_ID}', 'cust-a@avorria.test'),
        ('${CUST_B_ID}', 'cust-b@avorria.test');

      INSERT INTO public.profiles (id, role, full_name) VALUES
        ('${ADMIN_ID}', 'admin', 'Admin User'),
        ('${TECH_ID}', 'technician', 'Tech User'),
        ('${CUST_A_ID}', 'customer', 'Customer A'),
        ('${CUST_B_ID}', 'customer', 'Customer B');
    `);
  });

  afterAll(async () => {
    await pg.close();
  });

  it("keeps the admin table to the server alone (0013)", async () => {
    await pg.exec(`INSERT INTO public.control_records (collection, id, data) VALUES ('staff', 's1', '{"name":"Owner"}')`);
    await expect(pg.exec(`INSERT INTO public.control_records (collection, id, data) VALUES ('staff', 's1', '{}')`)).rejects.toThrow(/duplicate/);
    await expect(pg.exec(`INSERT INTO public.control_records (collection, id, data) VALUES ('other', 'x', '{}')`)).rejects.toThrow(/check/);
    for (const kind of ["clients", "photos", "stock", "vanchecks", "tags", "faults", "offers", "optouts", "gifts", "holds", "tasks", "leads", "quotes", "invoices", "costs", "suppliers", "orders", "renewals", "crm"]) await pg.exec(`INSERT INTO public.control_records (collection, id, data) VALUES ('${kind}', 'x', '{}')`);
    expect((await pg.query(`SELECT data FROM public.control_records WHERE collection = 'settings' AND id = 'schema'`)).rows).toEqual([{ data: { version: 17 } }]);
    await pg.exec("BEGIN");
    await pg.exec(`SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claim.sub', '${ADMIN_ID}', true);`);
    expect((await pg.query(`SELECT id FROM public.control_records`)).rows).toHaveLength(0);
    await pg.exec("COMMIT");
    await pg.exec("BEGIN; SET LOCAL ROLE service_role;");
    const updated = await pg.query(`UPDATE public.control_records SET version = 2 WHERE id = 's1' AND version = 1 RETURNING id`);
    const stale = await pg.query(`UPDATE public.control_records SET version = 3 WHERE id = 's1' AND version = 1 RETURNING id`);
    await pg.exec("COMMIT");
    expect([updated.rows.length, stale.rows.length]).toEqual([1, 0]);
  });

  it("enforces PostgreSQL Row-Level Security across customers, organisations, inventory, and financial ledger", async () => {
    // Seed bikes for Customer A and Customer B + ledger entry + inventory item
    await pg.exec(`
      INSERT INTO public.bicycles (id, passport_code, owner_id, bicycle_type, make, model, model_year)
      VALUES
        ('aaaaaaaa-0000-4000-a000-000000000001', 'AV-PG-A1', '${CUST_A_ID}', 'Road', 'Factor', 'OSTRO', 2025),
        ('bbbbbbbb-0000-4000-a000-000000000002', 'AV-PG-B1', '${CUST_B_ID}', 'MTB', 'Santa Cruz', 'Hightower', 2025);

      INSERT INTO public.inventory_items (id, sku, manufacturer, description, category, cost_price_pence, selling_price_pence, physical_stock, ordered_stock)
      VALUES ('cccccccc-0000-4000-a000-000000000001', 'PG-SKU-1', 'Shimano', 'Dura-Ace Chain', 'Drivetrain', 2500, 5000, 5, 2);

      INSERT INTO public.financial_ledger_entries (idempotency_key, channel, entry_type, reference_id, customer_id, gross_pence, vat_pence, net_pence, collected)
      VALUES ('sale:pg:1', 'workshop', 'sale', 'JOB-PG-1', '${CUST_A_ID}', 12000, 2000, 10000, true);
    `);

    // Query as Customer A under RLS
    await pg.exec("BEGIN");
    await pg.exec(`SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claim.sub', '${CUST_A_ID}', true);`);
    const custABikes = await pg.query<{ passport_code: string }>(
      `SELECT passport_code FROM public.bicycles`,
    );
    const custALedger = await pg.query(`SELECT id FROM public.financial_ledger_entries`);
    const custAInv = await pg.query(`SELECT id FROM public.inventory_items`);
    await pg.exec("COMMIT");

    expect(custABikes.rows.map((r) => r.passport_code)).toEqual(["AV-PG-A1"]);
    expect(custALedger.rows.length).toBe(0);
    expect(custAInv.rows.length).toBe(0);

    // Query as Admin under RLS
    await pg.exec("BEGIN");
    await pg.exec(`SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claim.sub', '${ADMIN_ID}', true);`);
    const adminLedger = await pg.query(`SELECT id FROM public.financial_ledger_entries`);
    const adminInv = await pg.query(`SELECT sku FROM public.inventory_items`);
    await pg.exec("COMMIT");

    expect(adminLedger.rows.length).toBe(1);
    expect(adminInv.rows.length).toBe(1);
  });

  it("enforces database-level scheduling exclusion and atomic SELECT FOR UPDATE inventory allocation", async () => {
    await pg.exec(`
      INSERT INTO public.workshop_resources (id, name, resource_type, location_name)
      VALUES ('dddddddd-0000-4000-a000-000000000001', 'Bay 1', 'workshop_bay', 'Sheffield Hub');

      INSERT INTO public.engineering_jobs (id, job_reference, origin_type, customer_id, service_slug, service_category, delivery_mode, location_address)
      VALUES
        ('eeeeeeee-0000-4000-a000-000000000001', 'JOB-PG-101', 'booking', '${CUST_A_ID}', 'complete-service', 'servicing', 'workshop', 'Sheffield Hub'),
        ('eeeeeeee-0000-4000-a000-000000000002', 'JOB-PG-102', 'booking', '${CUST_B_ID}', 'essential-service', 'servicing', 'workshop', 'Sheffield Hub');
    `);

    // 1. Schedule first job -> succeeds
    await pg.query(
      `SELECT public.schedule_engineering_job($1, $2, $3, $4::date, $5, $6)`,
      [
        "eeeeeeee-0000-4000-a000-000000000001",
        TECH_ID,
        "dddddddd-0000-4000-a000-000000000001",
        "2027-07-15",
        "09:00-11:00",
        ADMIN_ID,
      ],
    );

    // 2. Schedule second job in same engineer/bay/slot -> Postgres unique index rejects!
    await expect(
      pg.query(
        `SELECT public.schedule_engineering_job($1, $2, $3, $4::date, $5, $6)`,
        [
          "eeeeeeee-0000-4000-a000-000000000002",
          TECH_ID,
          "dddddddd-0000-4000-a000-000000000001",
          "2027-07-15",
          "09:00-11:00",
          ADMIN_ID,
        ],
      ),
    ).rejects.toThrow();

    // 3. Atomic inventory allocation with idempotency_key
    await pg.query(
      `SELECT public.allocate_inventory_to_job($1, $2, $3, $4, $5)`,
      [
        "cccccccc-0000-4000-a000-000000000001",
        "eeeeeeee-0000-4000-a000-000000000001",
        3,
        TECH_ID,
        "alloc:job101:sku1",
      ],
    );
    // Replay with same idempotency_key -> does NOT double-deduct!
    await pg.query(
      `SELECT public.allocate_inventory_to_job($1, $2, $3, $4, $5)`,
      [
        "cccccccc-0000-4000-a000-000000000001",
        "eeeeeeee-0000-4000-a000-000000000001",
        3,
        TECH_ID,
        "alloc:job101:sku1",
      ],
    );

    const stockAfter = await pg.query<{ physical_stock: number }>(
      `SELECT physical_stock FROM public.inventory_items WHERE id = 'cccccccc-0000-4000-a000-000000000001'`,
    );
    expect(stockAfter.rows[0].physical_stock).toBe(2);

    // Over-allocation (request 3 when 2 remain) -> rejected, stock stays 2!
    await expect(
      pg.query(
        `SELECT public.allocate_inventory_to_job($1, $2, $3, $4, $5)`,
        [
          "cccccccc-0000-4000-a000-000000000001",
          "eeeeeeee-0000-4000-a000-000000000002",
          3,
          TECH_ID,
          "alloc:job102:sku1",
        ],
      ),
    ).rejects.toThrow(/Insufficient available stock/);
  });

  it("supports idempotent financial ledger posting and multiple partial refunds without key collisions", async () => {
    const r1 = await pg.query<{ id: string }>(
      `SELECT public.post_financial_ledger_entry($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) AS id`,
      ["refund:evt_1:part1", "events", "refund", "REG-1", CUST_A_ID, null, 0, 0, 1500, -250, -1250, 0, true],
    );
    const r2 = await pg.query<{ id: string }>(
      `SELECT public.post_financial_ledger_entry($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) AS id`,
      ["refund:evt_1:part2", "events", "refund", "REG-1", CUST_A_ID, null, 0, 0, 1500, -250, -1250, 0, true],
    );
    const dup = await pg.query<{ id: string }>(
      `SELECT public.post_financial_ledger_entry($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) AS id`,
      ["refund:evt_1:part1", "events", "refund", "REG-1", CUST_A_ID, null, 0, 0, 1500, -250, -1250, 0, true],
    );

    expect(r1.rows[0].id).not.toBe(r2.rows[0].id);
    expect(dup.rows[0].id).toBe(r1.rows[0].id);
  });

  it("rolls back PostgreSQL transactions cleanly on failure", async () => {
    await pg.exec("BEGIN");
    await pg.exec(`
      INSERT INTO public.operating_expenses (category, description, amount_net_pence, incurred_date, recorded_by)
      VALUES ('tools', 'Torque Wrench Calibration', 4500, '2026-12-01', '${ADMIN_ID}');
    `);
    await pg.exec("ROLLBACK");

    const res = await pg.query(`SELECT id FROM public.operating_expenses`);
    expect(res.rows.length).toBe(0);
  });

  it("executes controlled legacy JSON migration in dry-run and live import modes", async () => {
    const db = await readEcosystemDb();

    const dryReport = await runLegacyJsonMigration(db, { dryRun: true });
    expect(dryReport.dryRun).toBe(true);
    expect(dryReport.sourceChecksum.length).toBe(64);
    expect(dryReport.importedCount).toBe(0);
    expect(dryReport.classification.seedFixtureUsers).toBeGreaterThan(0);

    const liveReport = await runLegacyJsonMigration(db, {
      dryRun: false,
      executor: {
        query: (sql, params) => pg.query(sql, params),
      },
    });
    expect(liveReport.errors).toEqual([]);
    expect(liveReport.importedCount).toBeGreaterThan(0);

    const auditRows = await pg.query<{ status: string; source_checksum: string }>(
      `SELECT status, source_checksum FROM public.legacy_import_audit`,
    );
    expect(auditRows.rows.length).toBe(1);
    expect(auditRows.rows[0].status).toBe("imported");
    expect(auditRows.rows[0].source_checksum).toBe(dryReport.sourceChecksum);
  });

  it("enforces fail-closed production persistence configuration (never falls back to JSON)", () => {
    expect(() =>
      resolvePersistenceAdapter({
        NODE_ENV: "production",
        AVORRIA_PERSISTENCE_ADAPTER: "json",
      } as unknown as NodeJS.ProcessEnv),
    ).toThrow(/forbidden in production/i);

    expect(() =>
      resolvePersistenceAdapter({
        NODE_ENV: "production",
      } as unknown as NodeJS.ProcessEnv),
    ).toThrow(/Refusing silent fallback/i);

    expect(
      resolvePersistenceAdapter({
        NODE_ENV: "production",
        NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
        SUPABASE_SERVICE_ROLE_KEY: "service-key",
      } as unknown as NodeJS.ProcessEnv),
    ).toBe("supabase");
  });
});
