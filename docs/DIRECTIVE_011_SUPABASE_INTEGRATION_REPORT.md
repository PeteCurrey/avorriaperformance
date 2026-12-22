# DIRECTIVE 011 — SUPABASE INTEGRATION REPORT

**Project:** AVORRIA Performance Engineering  
**Directive:** 011 — Supabase Production Architecture & Persistence Engine

---

## 1. Installed Packages & Client Separation

- Installed `@supabase/supabase-js` (`2.121.0`), `@supabase/ssr` (`0.12.7`), `pg` (`8.23.1`), and `@electric-sql/pglite` (`0.6.4`, devDependency for real in-process PostgreSQL testing).
- Implemented four strictly separated modules:
  1. `src/lib/supabase/env.ts` — Environment validation and `resolvePersistenceAdapter()` fail-closed guard.
  2. `src/lib/supabase/client.ts` — Browser client (`createBrowserClient`) using only public anon key.
  3. `src/lib/supabase/server.ts` — Cookie-bound authenticated server client (`createServerClient`) preserving caller identity and RLS.
  4. `src/lib/supabase/admin.ts` — Server-only `service_role` client guarded by `typeof window === "undefined"`.
