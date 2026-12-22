# 05 — Feature-by-Feature Implementation Matrix

| Domain | Feature | Status | Notes |
|---|---|---|---|
| Brand & Design System | Matte graphite `#292C2D`, `#202324`, sage `#89917A`, `AVORRIA` wordmark, Sprinter L3H2 | **Completed** | Verified `0` legacy tokens in `src/` |
| Public Website | 40+ routes, service catalogue, postcode/zone calculator, SEO, sitemap | **Completed** | Built & verified via Playwright |
| Auth & RBAC | `scrypt` + HMAC cookie auth (`customer`, `fleet_manager`, `technician`, `admin`) | **Completed (Local Store)** | Ready for Supabase Auth cutover |
| Digital Bike Passport | Multi-bike registry, `AV-BIKE-XXXX`, QR code, public redaction, ownership transfers | **Completed (Local Store)** | Tested in Vitest & Playwright |
| AI Cycling Intelligence | 7 AI assistants, Bike Passport grounding, safety warnings, rate-limiting | **Completed (Deterministic Grounded)** | Optional external LLM hook ready |
| Memberships & Service Plans | `AVORRIA Free/Plus/Performance` + 5 Service Plans + Stripe webhook verification | **Partial (Stripe-Gated)** | Free tier active; paid tiers blocked until Stripe keys set |
| Fleet Management | `/fleet` portal, QR assets, defect logging, downtime, CSV export | **Completed (Local Store)** | Organisation-isolated |
| Events Platform | `/events`, capacity, waitlist, member-exclusive gating, admin creation | **Completed (Local Store)** | Tested end-to-end |
| Engineer & Admin Portals | `/engineer` checklists, voice notes, passport sign-off; `/admin` commercial reporting | **Completed (Local Store)** | Collected vs projected revenue separated |
