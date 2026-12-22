# DIRECTIVE 009 — SECURITY AND RLS REPORT

**Project:** AVORRIA Performance Engineering  
**Directive:** 009 — Commercial Intelligence, Financial Control & Business Performance

---

## 1. Access Control & Role Isolation

| Surface | Access Requirement | Non-Admin Behaviour |
| :--- | :--- | :--- |
| `GET /api/admin/intelligence` | `session?.role === "admin"` | Returns HTTP `403 Forbidden` (`{ error: "Forbidden: Executive intelligence access requires admin privileges." }`). |
| `/admin/intelligence` | Server-side `getCurrentSession()` check | Redirects unauthenticated users to `/login`; redirects non-admin users (`customer`, `technician`, `fleet`) to `/account`. |
| SEO / Indexing | `robots: { index: false, follow: false }` | Prevents search engine indexing of internal financial routes. |

---

## 2. Confidential Cost Protection

- Supplier acquisition costs (`costPricePence`), SKU margin percentages (`marginPercent`), engineering parts costs (`partsCostPence`), and purchase order exposure (`purchaseOrderExposurePence`) are computed exclusively inside `buildUnifiedCommercialReport` and returned only through the admin-guarded `/api/admin/intelligence` endpoint and `/admin/intelligence` server component.
- Customer-facing routes (`/account`, `/book`, `/passport/[id]`) and technician routes (`/engineer`) do not receive supplier cost or executive margin payloads.

---

## 3. Supabase RLS & Migration Governance

Migration `supabase/migrations/0009_commercial_intelligence.sql`:
- Enables Row Level Security (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`) on both `public.financial_ledger_entries` and `public.operating_expenses`.
- Restricts `SELECT`, `INSERT`, and `UPDATE` on both tables to authenticated users whose `public.profiles.role = 'admin'`.
- Enforces immutable ledger references via `UNIQUE (source_type, source_id, entry_type)` on `financial_ledger_entries` to prevent duplicate event ingestion.
- **Remote Application Status:** Not applied remotely. Local file-backed runtime store (`data/runtime/ecosystem.json`) remains the active development store until remote migration approval is granted.
