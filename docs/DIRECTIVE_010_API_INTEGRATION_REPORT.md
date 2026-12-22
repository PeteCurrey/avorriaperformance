# DIRECTIVE 010 — API INTEGRATION REPORT

**Project:** AVORRIA Performance Engineering  
**Directive:** 010 — Database Integration, Security & Production Acceptance

---

## 1. Cross-Module Integration Verification

1. **Booking → Engineering Job:** `POST /api/bookings` and `createJobsFromOrigin` produce individual `EngineeringJob` records per bicycle with distinct `jobReference` values.
2. **Job Completion → Bike Passport:** `completeJobAndUpdatePassport` appends a verified `PassportServiceEntry` to `DigitalBikePassport.records` and updates `nextRecommendedServiceDate`.
3. **Inventory Consumption → Stock & Job Parts:** `allocateInventoryToJob` decrements `physicalStock`, records an `allocate` `InventoryMovement`, and updates `job.allocatedParts` / `partsCostPence` / `partsRevenuePence`.
4. **Customer Variations → Authorised Job Value:** `decideJobVariation` updates `additionalLabourPence` and `partsRevenuePence` only on customer `"approved"` decision.
5. **Stripe Webhook → Membership & Invoices:** `POST /api/stripe/webhook` verifies HMAC `stripe-signature`, deduplicates via `processedStripeEvents`, activates membership (`verifiedPayment: true`), and records a `paid` `SubscriptionInvoiceRecord`.
6. **Admin Intelligence Endpoint:** `GET /api/admin/intelligence` returns live-computed `UnifiedCommercialReport` and read-only `AiCommercialInsight` exclusively to `admin` sessions.
