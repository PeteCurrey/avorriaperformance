# DIRECTIVE 012 — SECURITY AND PERFORMANCE REPORT

**Project:** AVORRIA Performance Engineering  
**Directive:** 012 — Hosted Supabase Staging, Integration & Production Release Rehearsal

---

## 1. Security Posture

- No secrets or tokens committed to Git (`.env*` excluded via `.gitignore`).
- `SUPABASE_SERVICE_ROLE_KEY` guarded by `typeof window === "undefined"` in `src/lib/supabase/admin.ts`.
- Stripe webhook verification (`verifyStripeWebhookSignature`) and replay deduplication verified.
- All remaining RLS tables hardened in `0010_database_security_and_integrity.sql` with non-recursive `public.is_admin()`.

## 2. Performance Posture

- **Local Build & Suites:** `next build` (`83` static pages, `103 kB` shared first-load JS), `vitest run` (`47/47` in `7.63s`), `playwright test --workers=2` (`12/12` in `14.2s`).
- **Hosted Staging Latency:** **Not yet measured** (pending isolated staging deployment).
