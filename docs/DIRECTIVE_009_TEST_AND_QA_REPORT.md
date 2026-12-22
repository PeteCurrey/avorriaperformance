# DIRECTIVE 009 — TEST AND QA REPORT

**Project:** AVORRIA Performance Engineering  
**Directive:** 009 — Commercial Intelligence, Financial Control & Business Performance

---

## 1. Automated Verification Summary

| Check | Command | Result | Scope & Notes |
| :--- | :--- | :--- | :--- |
| TypeScript | `./node_modules/.bin/tsc --noEmit` | **Passed** (`0` errors) | Full project typecheck including `src/lib/intelligence/`, `/api/admin/intelligence`, `/admin/intelligence`, and `tests/integration/directive-009-intelligence.test.ts`. |
| Unit & Integration Suite | `./node_modules/.bin/vitest run` | **Passed** (`10` files, `36/36` tests) | Includes `6/6` new Directive 009 tests alongside all `30` existing Directives 001–008 tests. |
| Production Build & Lint | `./node_modules/.bin/next build` | **Passed** (`82/82` static pages) | Compiled successfully; `Linting and checking validity of types` passed; `/admin/intelligence` and `/api/admin/intelligence` built cleanly. |
| End-to-End Suite | `./node_modules/.bin/playwright test` | **Passed** (`12/12` tests, `13.9s`) | Desktop, tablet, and mobile viewports across public routes, booking calculator, and customer passport journeys. |

---

## 2. Directive 009 Test Cases (`tests/integration/directive-009-intelligence.test.ts`)

1. **VAT Separation (`extractVatFromGross`)**: Verified `20%` UK standard VAT extraction (`£120.00` gross → `£100.00` net + `£20.00` VAT) and `0%` non-VAT registered regime (`£120.00` net + `£0.00` VAT).
2. **Cash vs. Pipeline Reconciliation**: Verified `netRevenueExVatPence + vatPositionPence === collectedCashPence`, strictly excluding `bookedUncollectedPipelinePence` from net revenue and cash.
3. **Inventory Valuation & Exposure**: Verified SKU cost valuation, retail valuation, potential gross margin, approved/ordered PO exposure, low-stock threshold alerts, and unallocated dead-stock detection.
4. **Workshop & Resource Utilisation**: Verified engineer job counts, completed job totals, authorised revenue, and workshop/mobile resource utilisation.
5. **Governed AI Commercial Analyst**: Verified period-scoped output, evidence citations, `verified_data` / `analytical_estimate` confidence labels, and read-only governance notice.
6. **RBAC `403` Enforcement**: Verified `GET /api/admin/intelligence` returns `403` for unauthenticated callers and `customer` sessions, and `200` for `admin` sessions.
