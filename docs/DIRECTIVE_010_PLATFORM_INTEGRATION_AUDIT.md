# DIRECTIVE 010 — PLATFORM INTEGRATION AUDIT

**Project:** AVORRIA Performance Engineering  
**Directive:** 010 — Database Integration, Security & Production Acceptance  
**Audit Scope:** Directives 001–009 (`src/`, `supabase/migrations/0001–0009`, `tests/`)

---

## 1. Executive Summary

The AVORRIA Performance Engineering application layer is **complete and internally consistent** across public routes, Digital Bike Passports, Memberships & Service Plans, AI Cycling Intelligence, Fleet Management, Events & Ticketing, Engineer Operations, and Commercial Intelligence (`/admin/intelligence`).

However, this audit establishes an essential architectural boundary:

1. **Application-Level Persistence:** The running Next.js application currently persists state to the local file-backed JSON store (`src/lib/ecosystem-store.ts` → `data/runtime/ecosystem.json`). There is **no live PostgreSQL/Supabase client** (`@supabase/supabase-js`) wired into `src/lib/` yet.
2. **Database-Level Verification Status:** Local PostgreSQL (`psql`) and Docker (`docker`) are not installed in the current build environment, so migrations `0001`–`0009` have been **statically and structurally audited**, not executed against a live PostgreSQL instance.
3. **Production Verification Status:** **Not yet production-verified.** Live Supabase migrations, Supabase Auth JWT bridging, Stripe live keys, and production RLS enforcement remain pending external environment provisioning and owner approval.

---

## 2. Implementation State by Directive

| Directive | Scope | Application Layer | SQL Migration Layer | Notes / Gaps |
| :--- | :--- | :--- | :--- | :--- |
| **001–003** | Core Website, Brand Lock & Digital Bike Identity | Complete (`82` static pages, `/passport/[id]`, QR, components, transfers) | `0001`–`0003` with RLS | Runtime reads/writes `ecosystem.json` rather than Postgres. |
| **004** | Memberships, Service Plans & Entitlements | Complete (`src/lib/entitlements.ts`, `/api/stripe/webhook`) | `0004` with RLS on transactions/invoices | Stripe runs in test/unconfigured mode (`STRIPE_SECRET_KEY` absent). |
| **005** | AI Cycling Intelligence | Complete (`src/lib/ai/*`, `/ai-bike-doctor`) | `0005` with user-scoped RLS | Context retrieval operates over `EcosystemDatabase`. |
| **006** | Fleet Management & Business Portal | Complete (`src/lib/fleet/*`, `/fleet`, `/api/fleet/*`) | `0006` with org-member RLS | `fleet_asset_movements`, `fleet_service_requests`, `fleet_notifications` lack RLS enablement in `0006`. |
| **007** | Events, Community & Experiences | Complete (`src/lib/events/*`, `/events`, `/api/events/*`) | `0007` extends `events` & `event_registrations` | `event_ticket_types` & `corporate_event_enquiries` lack RLS enablement in `0007`. |
| **008** | Engineer Operations & Workshop Management | Complete (`src/lib/operations/*`, `/admin/operations`, `/engineer`) | `0008` creates 7 operational tables | 6 of 7 new tables in `0008` lack RLS enablement; double-booking exclusion constraint exists only in JS mutex, not Postgres. |
| **009** | Commercial Intelligence & Financial Control | Complete (`src/lib/intelligence/*`, `/admin/intelligence`) | `0009` adds `financial_ledger_entries` & `operating_expenses` with admin RLS | `ordered_stock` exists in `domain.ts` (`InventoryItem`) but is absent from `0008` `inventory_items` SQL. |
