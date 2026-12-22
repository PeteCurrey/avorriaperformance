# 08 — Phased Delivery Plan

- **Stage 1 (Completed):** Brand lock, Sprinter L3H2 integration, 35+ public routes, central service catalogue, postcode/zone booking calculator.
- **Stage 2 (Completed):** Canonical route alignment (`/bike-passport` -> `/passport`, `/business-portal` -> `/fleet`, `/engineer-portal` -> `/engineer`), RBAC auth, Digital Bike Passports + QR, AI Cycling Intelligence, Service Plans, Events, Fleet, Engineer & Admin portals in staging store.
- **Stage 3 (Production Cutover — Pending Project Owner Keys):** Link live Supabase project, apply `0001` and `0002` migrations, swap `ecosystem-store.ts` adapters to Supabase server client, and configure `STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET`.
- **Stage 4 (Post-Launch Expansion):** Normalise `bicycle_components` and `entitlement_transactions` into dedicated relational tables (`0003`), connect live LLM API key, and activate automated email/SMS dispatch notifications.
