# AVORRIA — Security and Data Model

- **Validation:** Strict Zod schemas in `src/lib/validation.ts` for all `POST /api/bookings` and `POST /api/enquiries` payloads.
- **No Privileged Browser Exposure:** No service-role keys or admin mutations are exposed to the client.
- **Database & RLS (`supabase/migrations/0001_avorria_core_schema.sql`):**
  - `profiles` (RBAC: `customer`, `technician`, `admin`)
  - `services` (public read only where `published = true`)
  - `bicycles` & `service_records` (Digital Bike Passport — owner-scoped and technician/admin-scoped via RLS)
  - `booking_requests` (customer-scoped via RLS)
