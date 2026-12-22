# DIRECTIVE 012 — STAGING DEPLOYMENT REPORT

**Project:** AVORRIA Performance Engineering  
**Directive:** 012 — Hosted Supabase Staging, Integration & Production Release Rehearsal

---

## 1. Vercel & Staging Deployment State

- **Vercel Project Discovered:** `avorriaperformance` (`https://avorriaperformance.vercel.app`) under team `peter-currey-s-projects` (Hobby plan, Node 26.x).
- **Dedicated Staging Environment:** **NOT CONFIGURED** — No separate Vercel staging project or staging Supabase project exists, and the workspace is not linked to `.vercel`.
- **Fail-Closed Verification (Code-Verified):** `resolvePersistenceAdapter()` in `src/lib/supabase/env.ts` throws `FATAL` if `NODE_ENV === "production"` and `AVORRIA_PERSISTENCE_ADAPTER=json` or any required Supabase credential is missing — no silent JSON fallback is possible in production builds.
