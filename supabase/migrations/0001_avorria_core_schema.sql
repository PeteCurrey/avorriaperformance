-- Avorria Core PostgreSQL / Supabase Schema & Row-Level Security (RLS)
-- Status: Ready to apply when Supabase project is provisioned.

create extension if not exists "pgcrypto";

-- 1. User Profiles & Roles (RBAC)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'customer' check (role in ('customer', 'technician', 'admin')),
  full_name text not null,
  phone text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Admins can view all profiles"
  on public.profiles for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- 2. Service Catalogue
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  code text unique not null,
  name text not null,
  category text not null,
  price_pence integer not null check (price_pence >= 0),
  price_type text not null check (price_type in ('fixed', 'from', 'quote')),
  estimated_duration_minutes integer not null,
  required_capability text not null,
  capability_verified boolean not null default true,
  booking_eligible boolean not null default true,
  published boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.services enable row level security;

create policy "Public can read published services"
  on public.services for select
  using (published = true);

-- 3. Bicycles & Digital Bike Passports
create table if not exists public.bicycles (
  id uuid primary key default gen_random_uuid(),
  passport_code text unique not null,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  bicycle_type text not null,
  make text not null,
  model text not null,
  frame_identifier_masked text,
  next_recommended_service date,
  created_at timestamptz not null default now()
);

alter table public.bicycles enable row level security;

create policy "Owners can view their own bicycles"
  on public.bicycles for select
  using (auth.uid() = owner_id);

create policy "Technicians and admins can view assigned bicycles"
  on public.bicycles for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('technician', 'admin')
    )
  );

-- 4. Service Records (Digital Bike Passport Entries)
create table if not exists public.service_records (
  id uuid primary key default gen_random_uuid(),
  bicycle_id uuid not null references public.bicycles(id) on delete cascade,
  technician_id uuid references public.profiles(id),
  service_name text not null,
  work_completed jsonb not null default '[]'::jsonb,
  parts_installed jsonb not null default '[]'::jsonb,
  measurements jsonb not null default '[]'::jsonb,
  customer_approved_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.service_records enable row level security;

create policy "Owners can view their bicycle service records"
  on public.service_records for select
  using (
    exists (
      select 1 from public.bicycles b
      where b.id = service_records.bicycle_id and b.owner_id = auth.uid()
    )
  );

-- 5. Booking Requests
create table if not exists public.booking_requests (
  id uuid primary key default gen_random_uuid(),
  reference text unique not null,
  customer_id uuid references public.profiles(id),
  postcode text not null,
  zone text not null,
  status text not null default 'pending_dispatch_review',
  estimated_total_pence integer not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.booking_requests enable row level security;

create policy "Customers can view own booking requests"
  on public.booking_requests for select
  using (auth.uid() = customer_id);
