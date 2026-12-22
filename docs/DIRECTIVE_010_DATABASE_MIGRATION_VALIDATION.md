# DIRECTIVE 010 — DATABASE MIGRATION VALIDATION

**Project:** AVORRIA Performance Engineering  
**Migrations Audited:** `supabase/migrations/0001` through `0009`

---

## 1. Environment & Execution Disclosure

- `psql`: **Not installed** in workspace environment.
- `docker`: **Not installed** in workspace environment (`supabase start` requires Docker).
- `supabase` CLI: Installed (`/Users/petercurrey/.nvm/versions/node/v26.13.1/bin/supabase`).
- **Validation Method:** Automated chronological & non-destructive SQL validation via `tests/integration/directive-010-assurance.test.ts`, paired with manual line-by-line schema, constraint, and RLS inspection of `0001`–`0009`.
- **Remote Application:** **None.** No migrations were applied to any remote Supabase project.

---

## 2. Chronological Dependency Chain (`0001`–`0009`)

| # | File | Primary Dependencies | Destructive SQL? | Findings |
| :--- | :--- | :--- | :--- | :--- |
| `0001` | `0001_avorria_core_schema.sql` | `auth.users` | None | Core `profiles`, `services`, `bicycles`, `bookings`. |
| `0002` | `0002_avorria_ecosystem_schema.sql` | `0001` | None | `ownership_transfers`, `membership_subscriptions`, `service_plan_entitlements`, `fleet_organisations`, `events`, `event_registrations`. |
| `0003` | `0003_digital_bike_identity.sql` | `0001`, `0002` | None | `bicycle_components`, `maintenance_schedules`, `bicycle_ownership_history`. RLS enabled on all 3. |
| `0004` | `0004_recurring_revenue_entitlements.sql` | `0001`, `0002` | None | `entitlement_transactions`, `subscription_invoices`, `stripe_webhook_events`. |
| `0005` | `0005_ai_cycling_intelligence.sql` | `0001`–`0003` | None | 5 AI tables; RLS enabled on all 5. |
| `0006` | `0006_fleet_management_ecosystem.sql` | `0001`, `0002` | None | RLS enabled on `organisation_members`, `fleet_locations`, `fleet_contracts`; missing on `fleet_asset_movements`, `fleet_service_requests`, `fleet_notifications`. |
| `0007` | `0007_events_and_ticketing.sql` | `0001`, `0002` | None | Extends `events`, `event_registrations`; `event_feedback` has RLS `SELECT` only; `event_ticket_types` & `corporate_event_enquiries` lack RLS. |
| `0008` | `0008_operations_and_workshop.sql` | `0001`–`0003`, `0006` | None | `engineering_jobs` has RLS `SELECT` for customer only; missing RLS on `workshop_resources`, `job_status_history`, `job_inspections`, `job_variations`, `inventory_items`, `inventory_movements`, `purchase_requests`, `job_quality_reviews`. Missing `ordered_stock` column on `inventory_items`. |
| `0009` | `0009_commercial_intelligence.sql` | `0001`, `0002` | None | `financial_ledger_entries` (`idempotency_key text unique not null`) & `operating_expenses` both have admin-only RLS. Rollback comment lists `financial_period_snapshots` which is not created in `0009`. |

---

## 3. Required Pre-Production Remediation Migration (`0010_rls_and_schema_hardening.sql`)

Before applying `0001`–`0009` to a live Supabase project, a hardening migration (`0010`) should:
1. Enable RLS + role-appropriate policies on all remaining tables in `0006`, `0007`, and `0008`.
2. Add `ordered_stock integer not null default 0 check (ordered_stock >= 0)` to `public.inventory_items`.
3. Add a partial unique index on `public.engineering_jobs (assigned_engineer_id, scheduled_date, scheduled_window) WHERE assigned_engineer_id IS NOT NULL AND status NOT IN ('completed', 'closed', 'cancelled')` (and equivalent for `resource_id`) to enforce anti-double-booking in Postgres.
4. Restrict customer `SELECT` on `public.engineering_jobs` via a view/RPC so `internal_notes` and `parts_cost_pence` are never selectable by customer JWTs at the PostgREST layer.
