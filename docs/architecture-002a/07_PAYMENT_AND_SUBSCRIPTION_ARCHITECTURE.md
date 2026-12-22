# 07 — Payment and Subscription Architecture

1. **Pre-Launch Booking Guardrail:** `POST /api/bookings` persists requests with `paymentStatus: "not_charged_prelaunch"` and never attempts card charges until Stripe is explicitly activated.
2. **Stripe Checkout & Webhook Verification (`src/lib/stripe.ts`, `src/app/api/stripe/webhook/route.ts`):**
   - `POST /api/subscriptions` returns `402` if `STRIPE_SECRET_KEY` is not configured, preventing unverified activation of `AVORRIA Plus`, `AVORRIA Performance`, or any `Service Plan`.
   - `POST /api/stripe/webhook` verifies `stripe-signature` using `HMAC-SHA256` + `crypto.timingSafeEqual` before setting `verifiedPayment: true` and activating entitlements.
3. **Commercial Revenue Separation:** `/admin` explicitly separates **Collected Revenue** (`collectedMrrPence`, `collectedArrPence`, `collectedFleetRevenuePence`) from **Projected Revenue** (`projectedFleetContractPence`, `projectedBookingPipelinePence`).
