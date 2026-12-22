-- Avorria Ecosystem Migration 0002: Complete Digital Platform Schema & RLS
-- Covers: Bike Passports, Components, Ownership Transfers, AI Logs, Memberships,
-- Service Plans, Entitlements, Fleet Management, Events, Audit Logs & GDPR Controls.

-- 1. Extend profiles roles for fleet_manager
alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('customer', 'fleet_manager', 'technician', 'admin'));

-- 2. Extend bicycles for full Digital Bike Passport
alter table public.bicycles
  add column if not exists model_year integer,
  add column if not exists frame_size text,
  add column if not exists serial_number_encrypted text,
  add column if not exists purchase_date date,
  add column if not exists drivetrain_spec text,
  add column if not exists braking_spec text,
  add column if not exists suspension_spec text,
  add column if not exists component_inventory jsonb not null default '[]'::jsonb,
  add column if not exists upgrade_history jsonb not null default '[]'::jsonb,
  add column if not exists qr_token text unique,
  add column if not exists public_share_enabled boolean not null default true,
  add column if not exists fleet_id uuid;

-- 3. Ownership Transfer Requests
create table if not exists public.ownership_transfers (
  id uuid primary key default gen_random_uuid(),
  bicycle_id uuid not null references public.bicycles(id) on delete cascade,
  from_owner_id uuid not null references public.profiles(id),
  to_email text not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'cancelled')),
  created_at timestamptz not null default now()
);

alter table public.ownership_transfers enable row level security;

create policy "Owners can manage own transfer requests"
  on public.ownership_transfers for all
  using (auth.uid() = from_owner_id);

-- 4. Memberships & Service Plans (Separate Products)
create table if not exists public.membership_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  tier text not null check (tier in ('avorria-free', 'avorria-plus', 'avorria-performance')),
  billing_cycle text not null check (billing_cycle in ('free', 'monthly', 'annual')),
  status text not null check (status in ('active', 'past_due', 'cancelled', 'unverified')),
  stripe_subscription_id text unique,
  verified_payment boolean not null default false,
  current_period_end timestamptz,
  created_at timestamptz not null default now()
);

alter table public.membership_subscriptions enable row level security;

create policy "Users can view own membership"
  on public.membership_subscriptions for select
  using (auth.uid() = user_id);

create table if not exists public.service_plan_entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  bicycle_id uuid references public.bicycles(id),
  plan_slug text not null,
  included_visits_total integer not null,
  included_visits_used integer not null default 0,
  verified_payment boolean not null default false,
  status text not null default 'pending_payment' check (status in ('active', 'pending_payment', 'exhausted', 'expired')),
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.service_plan_entitlements enable row level security;

create policy "Users can view own service plan entitlements"
  on public.service_plan_entitlements for select
  using (auth.uid() = user_id);

-- 5. Fleet Organisations & Defect Logs
create table if not exists public.fleet_organisations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  manager_id uuid not null references public.profiles(id),
  locations jsonb not null default '[]'::jsonb,
  contract_tier text,
  annual_contract_pence integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.fleet_organisations enable row level security;

create policy "Fleet managers can view own organisation"
  on public.fleet_organisations for select
  using (auth.uid() = manager_id);

create table if not exists public.fleet_defects (
  id uuid primary key default gen_random_uuid(),
  fleet_id uuid not null references public.fleet_organisations(id) on delete cascade,
  bicycle_id uuid not null references public.bicycles(id) on delete cascade,
  reported_by uuid not null references public.profiles(id),
  severity text not null check (severity in ('low', 'medium', 'critical_grounded')),
  description text not null,
  downtime_hours integer not null default 0,
  status text not null default 'open' check (status in ('open', 'scheduled', 'resolved')),
  created_at timestamptz not null default now()
);

alter table public.fleet_defects enable row level security;

-- 6. Events & Registrations
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  category text not null,
  description text not null,
  event_date timestamptz not null,
  location text not null,
  capacity integer not null,
  price_pence integer not null default 0,
  member_exclusive boolean not null default false,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.events enable row level security;

create policy "Public can view published events"
  on public.events for select
  using (published = true);

create table if not exists public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null check (status in ('confirmed', 'waitlisted', 'cancelled')),
  created_at timestamptz not null default now(),
  unique(event_id, user_id)
);

alter table public.event_registrations enable row level security;

create policy "Users can view own event registrations"
  on public.event_registrations for select
  using (auth.uid() = user_id);

-- 7. AI Diagnostic Logs & Security Audit Logs
create table if not exists public.ai_diagnostic_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id),
  bicycle_id uuid references public.bicycles(id),
  assistant_type text not null,
  prompt_summary text not null,
  response_json jsonb not null,
  confirmed_by_technician boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  actor_role text not null,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.audit_logs enable row level security;
