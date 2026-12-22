-- Avorria Migration 0009: Commercial Intelligence, Financial Ledger & Expense Tracking
-- Additive, non-destructive extension of 0001–0008. Do not apply remotely without approval.
-- Rollback: DROP TABLE IF EXISTS public.financial_ledger_entries, public.operating_expenses, public.financial_period_snapshots;

-- 1. Immutable Financial Ledger Entries (Single Source of Truth for Collected & Refunded Cash)
create table if not exists public.financial_ledger_entries (
  id uuid primary key default gen_random_uuid(),
  idempotency_key text unique not null,
  channel text not null check (channel in ('workshop', 'mobile', 'membership', 'service_plan', 'events', 'fleet', 'parts_retail')),
  entry_type text not null check (entry_type in ('sale', 'refund', 'discount', 'cogs', 'vat')),
  reference_id text not null,
  customer_id uuid references public.profiles(id),
  organisation_id uuid references public.fleet_organisations(id),
  gross_pence integer not null,
  discount_pence integer not null default 0,
  refund_pence integer not null default 0,
  vat_pence integer not null default 0,
  net_pence integer not null,
  cogs_pence integer not null default 0,
  collected boolean not null default false,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_ledger_occurred_channel
  on public.financial_ledger_entries (occurred_at, channel);

alter table public.financial_ledger_entries enable row level security;

create policy "Only admins can view financial ledger"
  on public.financial_ledger_entries for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- 2. Operating Expenses (Actual Recorded Expenditure Only)
create table if not exists public.operating_expenses (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  description text not null,
  amount_net_pence integer not null check (amount_net_pence >= 0),
  vat_pence integer not null default 0,
  incurred_date date not null,
  recorded_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

alter table public.operating_expenses enable row level security;

create policy "Only admins can manage operating expenses"
  on public.operating_expenses for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );
