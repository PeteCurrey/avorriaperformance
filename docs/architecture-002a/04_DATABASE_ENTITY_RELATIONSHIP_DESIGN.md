# 04 — Database Entity Relationship Design & Migration Governance

## 1. Mandatory Supabase Inspection Results (2026-12-22)
- **Supabase CLI:** Installed at `/Users/petercurrey/.nvm/versions/node/v26.13.1/bin/supabase`.
- **Project Link / Config:** No `supabase/config.toml`, no `supabase/.temp`, and no `.env*` files exist in the workspace.
- **Remote / Live Migration History:** `0` migrations applied remotely; no live Supabase project is linked.
- **Local Migrations:**
  1. `supabase/migrations/0001_avorria_core_schema.sql` (unapplied)
  2. `supabase/migrations/0002_avorria_ecosystem_schema.sql` (unapplied)

## 2. Normalised Entity Relationship Design (Target Supabase Schema)
```text
profiles (id, role, full_name, phone)
  ├──< bicycles (id, passport_code, owner_id, make, model, year, frame_size, serial_number_encrypted, qr_token, fleet_id)
  │      ├──< bicycle_components (planned normalisation from component_inventory jsonb)
  │      ├──< ownership_transfers (id, bicycle_id, from_owner_id, to_email, status)
  │      ├──< service_records (id, bicycle_id, technician_id, work_completed, parts_installed, measurements, customer_approved_at)
  │      └──< fleet_defects (id, fleet_id, bicycle_id, reported_by, severity, downtime_hours, status)
  ├──< membership_subscriptions (id, user_id, tier, billing_cycle, status, stripe_subscription_id, verified_payment)
  ├──< service_plan_entitlements (id, user_id, bicycle_id, plan_slug, included_visits_total, included_visits_used, verified_payment)
  ├──< fleet_organisations (id, name, manager_id, locations, contract_tier, annual_contract_pence)
  ├──< event_registrations (id, event_id, user_id, status) >── events
  ├──< ai_diagnostic_logs (id, user_id, bicycle_id, assistant_type, response_json, confirmed_by_technician)
  └──< audit_logs (id, actor_id, actor_role, action, entity_type, entity_id, metadata)
```

## 3. Migration Sequence & Rollback Strategy
- **Sequence:** Apply `0001_avorria_core_schema.sql` first, then `0002_avorria_ecosystem_schema.sql`, then future `0003_normalised_components_and_entitlements.sql` after project-owner approval.
- **Non-Destructive Guarantee:** No `DROP TABLE` or `TRUNCATE` statements. All additions use `CREATE TABLE IF NOT EXISTS` and `ADD COLUMN IF NOT EXISTS`.
- **Ownership Continuity:** `service_records` reference `bicycles(id)` rather than `owner_id`, ensuring bikes preserve legitimate historical service records across ownership transfers.
