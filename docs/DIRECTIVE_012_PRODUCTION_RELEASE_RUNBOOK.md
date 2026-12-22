# DIRECTIVE 012 — PRODUCTION RELEASE RUNBOOK

**Project:** AVORRIA Performance Engineering  
**Directive:** 012 — Hosted Supabase Staging, Integration & Production Release Rehearsal

---

## 1. Release Sequence & Owner Checkpoints

1. **[Owner Checkpoint 1 — Backup & Isolation]:** Provision dedicated `avorria-performance-staging` Supabase project; snapshot production `srwnksmwmnctpuntsdxf` before any cutover. *(Reversible)*
2. **[Migrations `0001`–`0010`]:** Apply `0001` through `0010` in chronological order via `supabase db push` on staging first, then production upon sign-off. *(Schema additive; reversible only prior to live writes)*
3. **[Environment Configuration]:** Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `AVORRIA_AUTH_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and `AVORRIA_PERSISTENCE_ADAPTER=supabase` on Vercel. *(Reversible)*
4. **[Deployment & Health Verification]:** Deploy Next.js bundle and verify `GET /api/health/db` returns `200` with `adapter: "supabase"`. *(Reversible via Vercel rollback)*
5. **[Controlled Data Import]:** Run `runLegacyJsonMigration({ dryRun: true })`, review checksums/orphans, then execute live import if non-seed production records exist. *(Irreversible once live records mix; audit logged in `legacy_import_audit`)*
6. **[Smoke Test & Financial Reconciliation]:** Verify Auth login, RLS cross-customer isolation, `GET /api/admin/intelligence`, and Stripe test-mode webhook before enabling live Stripe keys.
7. **[Owner Checkpoint 2 — Live Billing]:** Explicit owner sign-off required before switching Stripe from test mode to live mode. *(Irreversible once live charges occur)*
