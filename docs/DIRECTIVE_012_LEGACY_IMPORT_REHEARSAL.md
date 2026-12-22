# DIRECTIVE 012 — LEGACY IMPORT REHEARSAL

**Project:** AVORRIA Performance Engineering  
**Directive:** 012 — Hosted Supabase Staging, Integration & Production Release Rehearsal

---

## 1. Dry-Run & Local PostgreSQL Import Verification

- `src/lib/persistence/json-migrator.ts` (`runLegacyJsonMigration`) was executed in both `dryRun: true` and `dryRun: false` against local PostgreSQL (`PGlite`) in `tests/integration/directive-011-postgres.test.ts`:
  - Computes 64-char SHA-256 `sourceChecksum` without modifying `data/runtime/ecosystem.json`.
  - Classifies seed/fixture users separately from non-seed records.
  - Records import audit metadata in `public.legacy_import_audit` with matching `source_checksum`.
- **Hosted Staging Import:** **BLOCKED (Not Executed)** — Pending isolated staging Supabase project; never run against production.
