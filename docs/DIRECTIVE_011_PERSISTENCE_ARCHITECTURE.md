# DIRECTIVE 011 — PERSISTENCE ARCHITECTURE

**Project:** AVORRIA Performance Engineering  
**Directive:** 011 — Supabase Production Architecture & Persistence Engine

---

## 1. Persistence Inventory (JSON Entity → Authoritative PostgreSQL Table)

| Domain Group | JSON Key (`ecosystem.json`) | PostgreSQL Table(s) | Migration |
| :--- | :--- | :--- | :--- |
| Users & Auth | `users` | `auth.users`, `public.profiles` | `0001` |
| Service Catalogue | `src/data/services.ts` | `public.services` | `0001` |
| Bookings | `bookings` | `public.bookings` | `0001` |
| Bike Passports & Components | `passports`, `ownershipTransfers` | `public.bicycles`, `public.bicycle_components`, `public.maintenance_schedules`, `public.bicycle_ownership_history`, `public.ownership_transfers` | `0001`–`0003` |
| Memberships & Entitlements | `memberships`, `servicePlanEntitlements`, `entitlementTransactions`, `invoices`, `promoCodes`, `processedStripeEvents`, `membershipPlanConfigs`, `servicePlanConfigs` | `public.membership_subscriptions`, `public.service_plan_entitlements`, `public.entitlement_transactions`, `public.subscription_invoices`, `public.promotional_codes`, `public.stripe_webhook_events`, `public.membership_plans_config`, `public.service_plans_config` | `0002`, `0004` |
| AI Cycling Intelligence | `cyclingProfiles`, `aiConversations`, `aiRecommendations`, `aiUsageTransactions` | `public.customer_cycling_profiles`, `public.ai_conversations`, `public.ai_messages`, `public.ai_recommendations`, `public.ai_usage_transactions` | `0005` |
| Fleet & Organisations | `fleets`, `organisationMembers`, `fleetLocations`, `fleetMovements`, `fleetContracts`, `fleetServiceRequests`, `fleetNotifications`, `fleetDefects` | `public.fleet_organisations`, `public.organisation_members`, `public.fleet_locations`, `public.fleet_asset_movements`, `public.fleet_contracts`, `public.fleet_service_requests`, `public.fleet_notifications`, `public.fleet_defects` | `0002`, `0006` |
| Events & Ticketing | `events`, `eventRegistrations`, `eventFeedback`, `corporateEventEnquiries` | `public.events`, `public.event_ticket_types`, `public.event_registrations`, `public.event_feedback`, `public.corporate_event_enquiries` | `0002`, `0007` |
| Operations, Scheduling & Inventory | `workshopResources`, `engineeringJobs`, `inventoryItems`, `inventoryMovements`, `purchaseRequests` | `public.workshop_resources`, `public.engineering_jobs`, `public.job_status_history`, `public.job_inspections`, `public.job_variations`, `public.inventory_items`, `public.inventory_movements`, `public.purchase_requests`, `public.job_quality_reviews` | `0008`, `0010` |
| Commercial Intelligence & Ledger | Derived (`financial-engine.ts`) | `public.financial_ledger_entries`, `public.operating_expenses`, `public.legacy_import_audit` | `0009`, `0010` |

---

## 2. Cutover & Fail-Closed Architecture

- **Authoritative Mode (`postgres` / `supabase`):** Server routes resolve persistence through `getPersistenceContext()` in `src/lib/persistence/repository.ts`.
- **Fail-Closed Production Rule:** When `NODE_ENV === "production"`, `assertProductionPersistenceConfig()` refuses to boot or fall back to JSON if `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, or `SUPABASE_SERVICE_ROLE_KEY` are missing, or if `AVORRIA_PERSISTENCE_ADAPTER === "json"` is requested.
- **Explicit Local Dev/Test Adapter:** Local development and non-DB unit tests may use the explicit `json` adapter (`ecosystem-store.ts`), while PostgreSQL integration tests execute against real isolated PostgreSQL (`PGlite` / staging Postgres).
