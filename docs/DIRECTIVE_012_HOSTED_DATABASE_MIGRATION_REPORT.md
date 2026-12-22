# DIRECTIVE 012 — HOSTED DATABASE MIGRATION REPORT

**Project:** AVORRIA Performance Engineering  
**Directive:** 012 — Hosted Supabase Staging, Integration & Production Release Rehearsal

---

## 1. Live Inspection of `srwnksmwmnctpuntsdxf` (`Avorria Performance`)

Using Supabase MCP read-only tools (`list_tables`, `list_migrations`, `execute_sql`, `get_advisors`):

- **Schema State:** All **49 tables** from `0001`–`0010` exist on `srwnksmwmnctpuntsdxf` with `rls_enabled: true` and `0` rows across all 49 tables.
- **Functions Present:** `allocate_inventory_to_job`, `is_admin`, `post_financial_ledger_entry`, `reconcile_goods_received`, and `schedule_engineering_job` are all present in `public`.
- **Migration History Tracking:** `list_migrations` returned `{"migrations":[]}`, indicating the schema was applied directly via SQL rather than tracked in `supabase_migrations.schema_migrations`.
- **Security Advisor Findings on `srwnksmwmnctpuntsdxf`:**
  1. `0028` / `0029`: `schedule_engineering_job`, `allocate_inventory_to_job`, `reconcile_goods_received`, `post_financial_ledger_entry`, and `is_admin` are executable by `anon` and `authenticated` via PostgREST `/rest/v1/rpc/...`.
  2. `0011`: The 4 operational/financial functions lack `SET search_path = public`.
  3. `0008`: `ai_diagnostic_logs`, `audit_logs`, and `fleet_defects` have RLS enabled with zero policies.
- **Remediation Staged Locally:** Created `supabase/migrations/0011_security_definer_and_search_path_hardening.sql` to revoke `anon`/`authenticated` `EXECUTE` on the privileged functions, lock `search_path = public`, and add the 3 missing RLS policies (not applied remotely).
