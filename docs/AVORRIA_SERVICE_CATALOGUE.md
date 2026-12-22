# AVORRIA — Service Catalogue

All services are centrally configured in `src/data/services.ts` (`SERVICE_CATALOGUE`) with:
- `slug`, `code`, `name`, `category`, `pricePence`, `priceType`, `estimatedDurationMinutes`
- `eligibleBicycleTypes`, `requiredTechnicianCapability`, `capabilityVerifiedForLaunch`
- `optionalExtras`, `includedChecks`, `serviceExclusions`, `bookingEligible`, `published`

Updating a price or description in `src/data/services.ts` updates the homepage pricing snapshot, `/services`, `/services/[slug]`, `/performance/[slug]`, `GET /api/services`, and `/book` quote calculations simultaneously.
