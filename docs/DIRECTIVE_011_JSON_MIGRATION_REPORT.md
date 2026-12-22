# DIRECTIVE 011 — JSON MIGRATION REPORT

**Project:** AVORRIA Performance Engineering  
**Directive:** 011 — Supabase Production Architecture & Persistence Engine

---

## 1. Controlled Legacy JSON Migration (`src/lib/persistence/json-migrator.ts`)

- Reads `EcosystemDatabase` (`data/runtime/ecosystem.json`) read-only without modifying or deleting the source file.
- Computes a 64-character SHA-256 `sourceChecksum`, validates foreign-key relationships (`passports -> users`, `eventRegistrations -> events`, `engineeringJobs -> passports`), detects duplicate emails/passports/job references, and classifies seed/fixture users (`usr-customer-1`, `usr-tech-1`, etc.) separately from non-seed records.
- Supports `dryRun: true` (zero writes) and transactional `dryRun: false` import (`BEGIN` / `COMMIT` / `ROLLBACK`) into `auth.users`, `public.profiles`, `public.bicycles`, `public.inventory_items`, and `public.legacy_import_audit`.
- Verified against real PostgreSQL (`PGlite`) in `tests/integration/directive-011-postgres.test.ts` with zero errors and matching checksum in `public.legacy_import_audit`.
