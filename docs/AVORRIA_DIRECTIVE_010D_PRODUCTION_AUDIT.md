# AVORRIA — DIRECTIVE 010D PRODUCTION AUDIT

**Project:** AVORRIA Performance Engineering  
**Live Deployment Audited:** `https://avorriaperformance.vercel.app`

---

## 1. Live Production Route Check (Before Fix)

| Route | Initial Live Status | Root Cause & Resolution |
| :--- | :--- | :--- |
| `/` | `200` | Restored Sprinter L3H2 hero visual (`getAsset("sprinter-van")`) and transparent pre-scroll header with animated `Explore` mega menu. |
| `/services`, `/performance`, `/mobile-workshop`, `/memberships`, `/book`, `/about`, `/passport` | `200` | Verified live; refined copy to remove excess jargon. |
| `/ai-bike-doctor` | **`500`** | `readEcosystemDb()` in `src/lib/ecosystem-store.ts` wrote to `process.cwd()/data/runtime` (`/var/task`, read-only on Vercel). Fixed via `os.tmpdir()` when `process.env.VERCEL` is set + read-only SSR fallback. |
| `/events` | **`500`** | Same `readEcosystemDb()` `EROFS` issue on Vercel serverless. Fixed in `src/lib/ecosystem-store.ts` and `src/lib/store.ts`. |
