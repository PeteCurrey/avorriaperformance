-- Avorria Migration 0003: Digital Bike Identity, Component Inventory & Maintenance Schedules
-- Non-destructive extension of 0001 and 0002. Do not apply remotely without approval.

-- 1. Extend bicycles with full registration & e-bike fields
alter table public.bicycles
  add column if not exists frame_colour text,
  add column if not exists serial_hash text,
  add column if not exists purchase_retailer text,
  add column if not exists purchase_price_pence integer,
  add column if not exists description text,
  add column if not exists is_ebike boolean not null default false,
  add column if not exists ebike_class text,
  add column if not exists motor_spec text,
  add column if not exists battery_spec text,
  add column if not exists registration_status text not null default 'active' check (registration_status in ('draft', 'active', 'archived')),
  add column if not exists photo_urls jsonb not null default '[]'::jsonb,
  add column if not exists documents jsonb not null default '[]'::jsonb;

create unique index if not exists idx_bicycles_active_serial_hash
  on public.bicycles (serial_hash)
  where serial_hash is not null and registration_status = 'active';

-- 2. Normalised Component Inventory
create table if not exists public.bicycle_components (
  id uuid primary key default gen_random_uuid(),
  bicycle_id uuid not null references public.bicycles(id) on delete cascade,
  category text not null,
  manufacturer text not null,
  model text not null,
  specification text,
  serial_number text,
  installed_date date,
  purchase_date date,
  service_interval_days integer,
  service_interval_km integer,
  condition text not null default 'optimal' check (condition in ('optimal', 'monitor', 'replace_soon')),
  photo_urls jsonb not null default '[]'::jsonb,
  replacement_history jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.bicycle_components enable row level security;

create policy "Owners and technicians can view bicycle components"
  on public.bicycle_components for select
  using (
    exists (
      select 1 from public.bicycles b
      where b.id = bicycle_components.bicycle_id
        and (
          b.owner_id = auth.uid()
          or exists (
            select 1 from public.profiles p
            where p.id = auth.uid() and p.role in ('technician', 'admin')
          )
        )
    )
  );

create policy "Owners can manage their bicycle components"
  on public.bicycle_components for all
  using (
    exists (
      select 1 from public.bicycles b
      where b.id = bicycle_components.bicycle_id and b.owner_id = auth.uid()
    )
  );

-- 3. Maintenance Schedules (Time, Usage, Service, Technician-Recommended)
create table if not exists public.maintenance_schedules (
  id uuid primary key default gen_random_uuid(),
  bicycle_id uuid not null references public.bicycles(id) on delete cascade,
  component_id uuid references public.bicycle_components(id) on delete set null,
  title text not null,
  interval_type text not null check (interval_type in ('time_based', 'usage_based', 'service_specific', 'technician_recommended')),
  interval_days integer,
  interval_km integer,
  last_completed_at date,
  next_due_date date,
  source_note text not null,
  status text not null default 'upcoming' check (status in ('optimal', 'upcoming', 'overdue')),
  created_at timestamptz not null default now()
);

alter table public.maintenance_schedules enable row level security;

create policy "Owners can view their maintenance schedules"
  on public.maintenance_schedules for select
  using (
    exists (
      select 1 from public.bicycles b
      where b.id = maintenance_schedules.bicycle_id and b.owner_id = auth.uid()
    )
  );

-- 4. Ownership History (Immutable Audit Trail)
create table if not exists public.bicycle_ownership_history (
  id uuid primary key default gen_random_uuid(),
  bicycle_id uuid not null references public.bicycles(id) on delete cascade,
  owner_id uuid references public.profiles(id),
  owner_label text not null,
  acquired_at timestamptz not null default now(),
  transferred_at timestamptz
);

alter table public.bicycle_ownership_history enable row level security;

create policy "Current owners can view ownership history"
  on public.bicycle_ownership_history for select
  using (
    exists (
      select 1 from public.bicycles b
      where b.id = bicycle_ownership_history.bicycle_id and b.owner_id = auth.uid()
    )
  );
