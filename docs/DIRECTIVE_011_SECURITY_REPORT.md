# DIRECTIVE 011 — SECURITY REPORT

**Project:** AVORRIA Performance Engineering  
**Directive:** 011 — Supabase Production Architecture & Persistence Engine

---

## 1. Critical RLS Bug Discovered & Fixed via Real PostgreSQL Testing

During real PostgreSQL (`PGlite`) execution of `0001`–`0010`, querying `public.profiles` or any table whose RLS policy queried `public.profiles` triggered:
> `error: infinite recursion detected in policy for relation "profiles"`

**Root Cause:** `0001_avorria_core_schema.sql` defined `"Admins can view all profiles"` with an inline `EXISTS (SELECT 1 FROM public.profiles ...)` subquery.

**Remediation in `0010_database_security_and_integrity.sql`:**
- Added `public.is_admin()` (`SECURITY DEFINER`, `SET search_path = public`) to check admin role without re-entering `profiles` RLS.
- Replaced `"Admins can view all profiles"` with `USING (public.is_admin())`.

## 2. Complete RLS Coverage (`0010`)

`ENABLE ROW LEVEL SECURITY` + explicit role/organisation policies are now active on all remaining tables from `0004`, `0006`, `0007`, `0008`, `0009`, and `0010` (`legacy_import_audit`). Verified in real PostgreSQL: Customer A cannot read Customer B's `bicycles`, `inventory_items`, or `financial_ledger_entries`, while Admin can read `inventory_items` and `financial_ledger_entries`.
