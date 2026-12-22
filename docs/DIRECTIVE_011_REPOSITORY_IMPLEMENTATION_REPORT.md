# DIRECTIVE 011 — REPOSITORY IMPLEMENTATION REPORT

**Project:** AVORRIA Performance Engineering  
**Directive:** 011 — Supabase Production Architecture & Persistence Engine

---

## 1. Persistence Repository & Health Check

- `src/lib/persistence/repository.ts` introduces `PersistenceRepository` (`readSnapshot`, `writeSnapshot`, `healthCheck`) with `SupabasePersistenceRepository` and `JsonPersistenceRepository`.
- `src/app/api/health/db/route.ts` (`GET /api/health/db`) exposes structured persistence health status (`adapter`, `healthy`, `checkedAt`, `detail`) without logging or exposing tokens, passwords, or PII.
- **Fail-Closed Cutover:** In production (`NODE_ENV === "production"`), `resolvePersistenceAdapter()` throws a `FATAL` error if `AVORRIA_PERSISTENCE_ADAPTER=json` is configured or if Supabase credentials are missing — preventing silent fallback to JSON.
