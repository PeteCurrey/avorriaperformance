# DIRECTIVE 012 — AUTHENTICATION AND RLS REPORT

**Project:** AVORRIA Performance Engineering  
**Directive:** 012 — Hosted Supabase Staging, Integration & Production Release Rehearsal

---

## 1. Execution Status

- **Hosted Supabase Auth & PostgREST RLS:** **BLOCKED (Not Executed)** — Pending isolated staging Supabase project provisioning and `0001`–`0010` deployment.
- **Local PostgreSQL RLS & Application RBAC Verification (Verified):**
  - `tests/integration/directive-011-postgres.test.ts` verified PostgreSQL `SET LOCAL ROLE authenticated` + `request.jwt.claim.sub` isolation across Customer A, Customer B, and Admin (`bicycles`, `inventory_items`, `financial_ledger_entries`) with `public.is_admin()` preventing policy recursion.
  - `tests/integration/directive-010-assurance.test.ts` verified HTTP `403` / `401` enforcement across `/api/admin/intelligence`, `/api/operations/jobs`, and `/api/account/jobs`.

## 2. Staging Identity Plan (To Execute Once Staging DB Is Live)

Create 5 synthetic staging identities in Supabase Auth (`admin@staging.avorria.test`, `manager@staging.avorria.test`, `engineer@staging.avorria.test`, `customer@staging.avorria.test`, `supplier@staging.avorria.test`) and verify login, logout, token refresh, and cross-organisation isolation via `createSupabaseServerClient()` without `service_role`.
