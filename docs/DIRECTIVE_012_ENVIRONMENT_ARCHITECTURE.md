# DIRECTIVE 012 — ENVIRONMENT ARCHITECTURE

**Project:** AVORRIA Performance Engineering  
**Directive:** 012 — Hosted Supabase Staging, Integration & Production Release Rehearsal

---

## 1. Discovered Environment Matrix

| Component | Identifier / Endpoint | State | Notes |
| :--- | :--- | :--- | :--- |
| **Supabase Project (Sole Avorria Project)** | `srwnksmwmnctpuntsdxf` (`Avorria Performance`, `eu-west-1`, Postgres `17.12.0.012`) | `ACTIVE_HEALTHY`, `linked: false` | `.env.local` `NEXT_PUBLIC_SUPABASE_URL` points to `srwnksmwmnctpuntsdxf`. |
| **Supabase Staging Project** | *None provisioned* | **MISSING** | Only `Avorria Performance` (`srwnksmwmnctpuntsdxf`) and `Peak Bikes` (`eppddahwzrfeavsyxobz`) exist in org `rfycqbmmxqfxmemaqsan`. |
| **Vercel Project** | `avorriaperformance` (`https://avorriaperformance.vercel.app`) | Active under `peter-currey-s-projects` (Hobby, Node 26.x) | No local `.vercel` link; no dedicated staging Vercel project configured. |
| **Local `.env.local` Keys** | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `AVORRIA_AUTH_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Present locally | Pointing to `srwnksmwmnctpuntsdxf`; `AVORRIA_PERSISTENCE_ADAPTER` defaults to `json` in non-production unless explicitly set. |

---

## 2. Critical Isolation Finding

Because **no isolated staging Supabase project** exists in `rfycqbmmxqfxmemaqsan`, running staging migrations (`0001`–`0010`), synthetic user creation, or legacy JSON imports against `srwnksmwmnctpuntsdxf` would mutate the sole Avorria project. Per Directive 012's strict rule (*"Do not assume development and production are the same project"* / *"Never apply migrations to production"*), hosted execution is **BLOCKED** pending creation of an isolated `avorria-performance-staging` Supabase project (or explicit owner confirmation that `srwnksmwmnctpuntsdxf` is designated as staging).
