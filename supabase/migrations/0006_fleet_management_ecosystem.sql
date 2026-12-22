-- Avorria Migration 0006: Multi-Tenant Fleet Management, Contracts, Locations & Notifications
-- Additive, non-destructive extension of 0001–0005. Do not apply remotely without approval.

-- 1. Extend fleet_organisations with commercial & billing metadata
alter table public.fleet_organisations
  add column if not exists legal_name text,
  add column if not exists business_type text,
  add column if not exists primary_contact_name text,
  add column if not exists primary_contact_email text,
  add column if not exists billing_contact_email text,
  add column if not exists billing_address text,
  add column if not exists vat_number text,
  add column if not exists account_status text not null default 'active' check (account_status in ('onboarding', 'active', 'suspended', 'closed')),
  add column if not exists stripe_customer_id text,
  add column if not exists internal_notes text;

-- 2. Extend bicycles with canonical fleet operational fields
alter table public.bicycles
  add column if not exists fleet_asset_code text,
  add column if not exists fleet_status text not null default 'active' check (fleet_status in ('active', 'available', 'in_use', 'under_maintenance', 'awaiting_parts', 'out_of_service', 'retired', 'sold_transferred')),
  add column if not exists fleet_location_id uuid,
  add column if not exists fleet_department text;

-- 3. Organisation Members & Roles
create table if not exists public.organisation_members (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.fleet_organisations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('owner', 'fleet_manager', 'operations_manager', 'read_only')),
  assigned_location_ids jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  unique (organisation_id, user_id)
);

alter table public.organisation_members enable row level security;

create policy "Members can view own organisation membership"
  on public.organisation_members for select
  using (
    exists (
      select 1 from public.organisation_members m
      where m.organisation_id = organisation_members.organisation_id and m.user_id = auth.uid()
    )
  );

-- 4. Fleet Locations & Movement History
create table if not exists public.fleet_locations (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.fleet_organisations(id) on delete cascade,
  name text not null,
  address text not null,
  postcode text not null,
  primary_contact text,
  contact_phone text,
  operating_notes text,
  created_at timestamptz not null default now()
);

alter table public.fleet_locations enable row level security;

create policy "Organisation members can view fleet locations"
  on public.fleet_locations for select
  using (
    exists (
      select 1 from public.organisation_members m
      where m.organisation_id = fleet_locations.organisation_id and m.user_id = auth.uid()
    )
  );

create table if not exists public.fleet_asset_movements (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.fleet_organisations(id) on delete cascade,
  bicycle_id uuid not null references public.bicycles(id) on delete cascade,
  from_location_id uuid references public.fleet_locations(id),
  to_location_id uuid not null references public.fleet_locations(id),
  moved_by uuid not null references public.profiles(id),
  notes text,
  moved_at timestamptz not null default now()
);

-- 5. Fleet Contracts & Organisation Entitlements
create table if not exists public.fleet_contracts (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.fleet_organisations(id) on delete cascade,
  contract_reference text unique not null,
  structure text not null check (structure in ('per_bike_monthly', 'tiered_fleet', 'planned_maintenance', 'bespoke')),
  status text not null default 'active' check (status in ('draft', 'active', 'renewal_due', 'expired', 'cancelled')),
  billing_frequency text not null check (billing_frequency in ('monthly', 'annual', 'invoice_only')),
  agreed_price_pence integer not null check (agreed_price_pence >= 0),
  contracted_bike_quantity integer not null default 1,
  included_visits_total integer not null default 0,
  included_visits_used integer not null default 0,
  start_date date not null,
  renewal_date date not null,
  sla_summary text,
  exclusions text,
  created_at timestamptz not null default now()
);

alter table public.fleet_contracts enable row level security;

create policy "Organisation members can view own contracts"
  on public.fleet_contracts for select
  using (
    exists (
      select 1 from public.organisation_members m
      where m.organisation_id = fleet_contracts.organisation_id and m.user_id = auth.uid()
    )
  );

-- 6. Grouped & Individual Fleet Service Requests
create table if not exists public.fleet_service_requests (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.fleet_organisations(id) on delete cascade,
  location_id uuid references public.fleet_locations(id),
  requested_by uuid not null references public.profiles(id),
  request_type text not null check (request_type in ('single_inspection', 'individual_service', 'grouped_service', 'recurring_programme')),
  bicycle_ids jsonb not null default '[]'::jsonb,
  service_slug text not null,
  preferred_date date not null,
  priority_notes text,
  status text not null default 'pending_review' check (status in ('pending_review', 'accepted', 'booking_confirmed', 'completed', 'declined')),
  booking_reference text,
  created_at timestamptz not null default now()
);

-- 7. Fleet Notifications (Permission-Aware)
create table if not exists public.fleet_notifications (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.fleet_organisations(id) on delete cascade,
  event_type text not null,
  message text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
