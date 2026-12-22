# AVORRIA — Booking Workflow

Implemented in `src/components/booking/BookingFlow.tsx`, `src/lib/booking-calculator.ts`, `src/lib/validation.ts`, and `src/app/api/bookings/route.ts`:

1. **Postcode & Zone Check:** Extracts outward prefix and matches against `SERVICE_AREAS` (Zone A: £0 travel; Zone B: £10 travel waived on 2+ bikes or £150+; Zone C: £15 travel with £79 minimum booking).
2. **Multi-Bike & Extras:** Supports 1–6 bicycles with per-bike type, make/model, service tier and optional extras.
3. **Appointment Request:** Collects preferred date and arrival window without fabricating real-time calendar slots.
4. **Policy & Approval Gates:** Requires explicit acceptance of booking/cancellation terms and prior-approval policy for parts/additional work.
5. **Pre-Launch Payment Guardrail:** Persists validated booking requests (`status: pending_dispatch_review`, `paymentStatus: not_charged_prelaunch`) and returns a server-generated `AV-XXXXXX` reference only after persistence succeeds.
