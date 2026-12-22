# DIRECTIVE 010 — SECURITY AND RLS REPORT

**Project:** AVORRIA Performance Engineering  
**Directive:** 010 — Database Integration, Security & Production Acceptance

---

## 1. Application-Layer Access Control Matrix (Verified via Automated Tests)

| Endpoint / Surface | Unauthenticated | Customer | Technician | Fleet | Admin | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET /api/admin/intelligence` | `403` | `403` | `403` | `403` | `200` | **PASS** |
| `GET /api/operations/jobs` | `403` | `403` | `200` (assigned only) | `403` | `200` (all) | **PASS** |
| `GET /api/account/jobs` | `401` | `200` (own only, sanitized) | `200` (own only) | `200` (own only) | `200` | **PASS** |
| `POST /api/operations/variations` (`decide`) | `401` | `200` (own job) / `403` (other customer) | `403` (cannot self-approve) | `200` (own job) | `200` | **PASS** (note below) |
| `POST /api/operations/inventory` (`add_item`) | `403` | `403` | `403` | `403` | `201` | **PASS** |
| `GET /api/operations/inventory` | `403` | `403` | `200` | `403` | `200` | **PASS (Note)** |
| `POST /api/stripe/webhook` (bad signature) | `400` | `400` | `400` | `400` | `400` | **PASS** |

---

## 2. Security Observations & Remediation Notes

1. **Sanitized Customer Job View (`sanitizeJobForCustomer`):**
   - `internalNotes` is deleted (`undefined` in JSON response).
   - `partsCostPence` is overwritten to `0` so supplier cost is never leaked to customers.
2. **Technician Inventory Cost Visibility (`GET /api/operations/inventory`):**
   - Currently returns full `InventoryItem` objects (including `costPricePence`) to `technician` callers. Recommend stripping `costPricePence` for `technician` role if supplier cost confidentiality is required for workshop staff.
3. **Variation Decision Guard when `job.customerId` is Absent:**
   - `decideJobVariation` checks `if (job.customerId && job.customerId !== params.customerUserId) return 403`. For walk-in jobs without `customerId`, require `admin` role to decide on behalf of an unlinked customer.
4. **Database-Level RLS Gaps (Pending Supabase Migration):**
   - As documented in `DIRECTIVE_010_DATABASE_MIGRATION_VALIDATION.md`, `0006`, `0007`, and `0008` have tables without `ENABLE ROW LEVEL SECURITY` in SQL. These must be remediated in `0010` before exposing Supabase PostgREST directly to browser JWTs.
