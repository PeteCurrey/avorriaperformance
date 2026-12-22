-- Avorria Migration 0004: Memberships, Service Plans, Entitlements, Invoices & Stripe Webhook Deduplication
-- Non-destructive extension of 0001–0003. Do not apply remotely without approval.

-- 1. Configurable Membership & Service Plan Catalogues
create table if not exists public.membership_plans_config (
  id text primary key,
  name text not null,
  monthly_price_pence integer not null check (monthly_price_pence >= 0),
  annual_price_pence integer not null check (annual_price_pence >= 0),
  labour_discount_percent integer not null default 0,
  included_annual_checks integer not null default 0,
  priority_window text not null,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.service_plans_config (
  slug text primary key,
  name text not null,
  monthly_price_pence integer not null check (monthly_price_pence >= 0),
  annual_price_pence integer not null check (annual_price_pence >= 0),
  included_visits_per_year integer not null check (included_visits_per_year >= 0),
  eligible_bicycle_types jsonb not null default '[]'::jsonb,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 2. Promotional Codes & Introductory Offers
create table if not exists public.promotional_codes (
  code text primary key,
  discount_percent integer not null check (discount_percent > 0 and discount_percent <= 100),
  applies_to text not null check (applies_to in ('membership', 'service_plan', 'all')),
  active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

-- 3. Entitlement Transactions Ledger (Audit & Concurrency Integrity)
create table if not exists public.entitlement_transactions (
  id uuid primary key default gen_random_uuid(),
  entitlement_id uuid not null references public.service_plan_entitlements(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  bicycle_id uuid references public.bicycles(id),
  booking_reference text,
  transaction_type text not null check (transaction_type in ('allocate', 'redeem', 'reverse', 'expire')),
  visits_delta integer not null,
  notes text not null,
  created_at timestamptz not null default now()
);

create unique index if not exists idx_entitlement_unique_booking_redemption
  on public.entitlement_transactions (entitlement_id, booking_reference)
  where transaction_type = 'redeem' and booking_reference is not null;

alter table public.entitlement_transactions enable row level security;

create policy "Users can view own entitlement transactions"
  on public.entitlement_transactions for select
  using (auth.uid() = user_id);

-- 4. Subscription Invoices & Failed Payment Tracking
create table if not exists public.subscription_invoices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  stripe_invoice_id text unique,
  product_type text not null check (product_type in ('membership', 'service_plan')),
  product_name text not null,
  amount_pence integer not null check (amount_pence >= 0),
  status text not null check (status in ('paid', 'open', 'past_due', 'failed', 'void')),
  period_start timestamptz,
  period_end timestamptz,
  created_at timestamptz not null default now()
);

alter table public.subscription_invoices enable row level security;

create policy "Users can view own invoices"
  on public.subscription_invoices for select
  using (auth.uid() = user_id);

-- 5. Stripe Webhook Event Deduplication
create table if not exists public.stripe_webhook_events (
  stripe_event_id text primary key,
  event_type text not null,
  processed_at timestamptz not null default now()
);
