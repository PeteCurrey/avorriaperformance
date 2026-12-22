# 06 — Security and RLS Strategy

1. **Zero Client Trust:** Prices, postcode travel fees, membership tiers, and service plan entitlements are always computed and verified server-side.
2. **No Exposed Credentials:** No `SUPABASE_SERVICE_ROLE_KEY`, `STRIPE_SECRET_KEY`, or `AVORRIA_AUTH_SECRET` is ever referenced in client components.
3. **RBAC & Organisation Isolation:**
   - `/api/admin/*` requires `role === "admin"` (`403` otherwise).
   - `/api/fleet` requires `role === "fleet_manager" | "admin"` and scopes queries to `fleet.managerId === session.userId`.
   - `/api/engineer/jobs` requires `role === "technician" | "admin"` and scopes to assigned technician jobs.
   - `/api/passports/[id]` returns redacted data (`sanitizePassportForPublic`) to unauthenticated QR callers and full data only to owner/technician/admin.
4. **Immutable Signed Service Records:** Completed jobs (`status === "completed"`) cannot be overwritten via `POST /api/engineer/jobs` (`409 Conflict`).
5. **AI Rate Limiting & Audit Logging:** `src/lib/rate-limit.ts` limits `/api/ai` to 20 requests/min per user/IP, and `appendAuditLog` records sensitive mutations.
