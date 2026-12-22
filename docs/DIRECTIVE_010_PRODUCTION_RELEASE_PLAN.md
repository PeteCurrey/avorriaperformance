# DIRECTIVE 010 — PRODUCTION RELEASE PLAN

**Project:** AVORRIA Performance Engineering  
**Directive:** 010 — Database Integration, Security & Production Acceptance

---

## 1. Component Readiness Classification

| Component | Classification | Rationale |
| :--- | :--- | :--- |
| Public Website, Brand System, Booking Calculator & SEO | **A. Verified and production-ready** | Built, prerendered (`82` static routes), and E2E verified. |
| Digital Bike Passport, Events, Fleet, Operations & Intelligence App Logic | **B. Verified but awaiting database deployment** | Verified against `ecosystem-store.ts` (`41/41` Vitest); requires Supabase client wiring (`@supabase/supabase-js`) to replace `ecosystem.json`. |
| Migrations `0006`–`0008` RLS & DB-level Slot Exclusion | **C. Requires remediation** | Add `0010_rls_and_schema_hardening.sql` enabling RLS on remaining `0006`/`0007`/`0008` tables, adding `ordered_stock`, and adding Postgres slot exclusion indexes. |
| Live Supabase Deployment & Live Stripe Billing | **D. Blocked pending external configuration or owner approval** | Requires `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and explicit owner sign-off. |

---

## 2. Controlled Production Cutover Sequence

1. **Pre-Cutover Backup:** Snapshot target Supabase Postgres database before any migration.
2. **Environment Variables:** Configure `AUTH_SECRET`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (server-only), `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`.
3. **Migration Execution Order:** Apply `0001` → `0002` → `0003` → `0004` → `0005` → `0006` → `0007` → `0008` → `0009` → `0010` (hardening) in a single audited release window.
4. **Post-Migration Verification:** Verify `pg_tables` (`rowsecurity = true` on all non-public tables), test non-admin JWT rejection (`403`), and test Stripe webhook signature verification in test mode before switching to live keys.
5. **Rollback Limitations:** Additive `CREATE TABLE` / `ADD COLUMN` migrations can be rolled back via `DROP TABLE` / `DROP COLUMN` *only* before live production writes occur; once live financial ledger entries exist, roll back application code only and preserve ledger data.
