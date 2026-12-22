# DIRECTIVE 006 — Fleet Management Audit & Architecture

**Date:** 2026-12-22  
**Project:** AVORRIA Performance Engineering

---

## 1. Existing Reusable Functionality & Gaps

| Domain | Existing State | Directive 006 Extension |
|---|---|---|
| Bicycle & Passport | `DigitalBikePassport` (`src/types/domain.ts`) with `fleetOrganisationId` & `fleetAssetCode` | Reuse canonical `DigitalBikePassport`; add `fleetStatus`, `fleetLocationId`, `fleetDepartment` (no duplicate bicycle table) |
| Organisations | `FleetOrganisation` with `id`, `name`, `managerId`, `locations[]`, `contractTier`, `annualContractPence`, `collectedSpendPence` | Extend with `legalName`, `businessType`, `billingEmail`, `vatNumber`, `accountStatus`, `internalNotes` (admin-only), `stripeCustomerId` |
| Users & Roles | Single `managerId` on `FleetOrganisation` | Add `OrganisationMember` (`owner`, `fleet_manager`, `operations_manager`, `read_only`) with strict per-org isolation |
| Locations | String array `locations[]` | Normalise to `FleetLocation` (postcode coverage via `lookupPostcodeArea`), plus `FleetAssetMovement` history |
| Contracts & Entitlements | `annualContractPence` static number | Add `FleetContract` (per-bike monthly, tiered, planned maintenance, bespoke) preserving historical contract pricing + org-scoped `FleetEntitlement` |
| Service Requests & Bulk Onboarding | None | Add CSV bulk import (preview + atomic commit), grouped & individual `FleetServiceRequest`, `FleetNotification`, and `Fleet AI Intelligence` |

## 2. Database Migration Plan (`supabase/migrations/0006_fleet_management_ecosystem.sql`)
Additive, non-destructive tables: `organisation_members`, `fleet_locations`, `fleet_asset_movements`, `fleet_contracts`, `fleet_entitlements`, `fleet_service_requests`, `fleet_notifications`. **Not applied remotely.**
