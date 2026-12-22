# DIRECTIVE 011 — DATABASE TEST REPORT

**Project:** AVORRIA Performance Engineering  
**Directive:** 011 — Supabase Production Architecture & Persistence Engine

---

## 1. Real PostgreSQL Execution Environment

- **Engine:** Isolated local PostgreSQL 17 (`@electric-sql/pglite@0.6.4`) executing `supabase/migrations/0001` through `0010` sequentially.
- **Test File:** `tests/integration/directive-011-postgres.test.ts` (`6/6` tests passing).

---

## 2. Database-Verified Scenarios

1. **Migrations `0001`–`0010` Execution:** All 10 SQL migrations executed in order against PostgreSQL with `auth.users`, `auth.uid()`, `authenticated`, and `anon` roles.
2. **RLS & Cross-Customer / Admin Isolation:** Verified `SET LOCAL ROLE authenticated` + `request.jwt.claim.sub`: Customer A sees only `AV-PG-A1` (`bicycles`), `0` rows in `financial_ledger_entries`, and `0` rows in `inventory_items`; Admin sees `financial_ledger_entries` and `inventory_items`. Fixed infinite recursion in `0001` `profiles` policy via `public.is_admin()`.
3. **Database-Enforced Scheduling Exclusion:** Verified `public.schedule_engineering_job(...)` + partial unique index blocks double-booking of the same engineer/bay/slot.
4. **Atomic `SELECT FOR UPDATE` Inventory Allocation:** Verified `public.allocate_inventory_to_job(...)` deduplicates by `idempotency_key` and rejects over-allocation without negative stock.
5. **Idempotent Financial Ledger & Partial Refunds:** Verified `public.post_financial_ledger_entry(...)` stores distinct partial refunds (`refund:evt_1:part1`, `refund:evt_1:part2`) and deduplicates replays.
6. **Transaction Rollback & Legacy JSON Import:** Verified `BEGIN`/`ROLLBACK` leaves zero uncommitted rows, and `runLegacyJsonMigration` executes dry-run and live transactional import into `legacy_import_audit`.

---

## 3. Full Application Regression

- `./node_modules/.bin/tsc --noEmit`: Passed (`0` errors).
- `./node_modules/.bin/vitest run`: `12` files, `47/47` tests passed (`7.63s`).
- `./node_modules/.bin/next build`: Passed (`83/83` static pages).
- `./node_modules/.bin/playwright test --workers=2`: `12/12` E2E tests passed (`14.2s`).
