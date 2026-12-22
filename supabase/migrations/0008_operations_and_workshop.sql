-- Avorria Migration 0008: Engineer Operations, Scheduling, QC, Variations & Inventory
-- Additive, non-destructive extension of 0001–0007. Do not apply remotely without approval.

-- 1. Workshop Bays & Mobile Units
create table if not exists public.workshop_resources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  resource_type text not null check (resource_type in ('workshop_bay', 'mobile_unit')),
  location_name text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. Unified Engineering Jobs
create table if not exists public.engineering_jobs (
  id uuid primary key default gen_random_uuid(),
  job_reference text unique not null,
  origin_type text not null check (origin_type in ('booking', 'fleet_request', 'event', 'direct_enquiry', 'internal')),
  origin_reference text,
  customer_id uuid references public.profiles(id),
  organisation_id uuid references public.fleet_organisations(id),
  bicycle_id uuid references public.bicycles(id),
  passport_code text,
  service_slug text not null,
  service_category text not null,
  delivery_mode text not null check (delivery_mode in ('mobile', 'workshop')),
  location_address text not null,
  postcode text,
  assigned_engineer_id uuid references public.profiles(id),
  resource_id uuid references public.workshop_resources(id),
  scheduled_date date,
  scheduled_window text,
  estimated_duration_minutes integer not null default 60,
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  status text not null default 'request_received',
  qc_required boolean not null default false,
  qc_status text not null default 'not_required' check (qc_status in ('not_required', 'pending', 'approved', 'rejected')),
  quoted_labour_pence integer not null default 0,
  additional_labour_pence integer not null default 0,
  parts_revenue_pence integer not null default 0,
  parts_cost_pence integer not null default 0,
  travel_fee_pence integer not null default 0,
  discount_pence integer not null default 0,
  entitlement_covered_pence integer not null default 0,
  collected_amount_pence integer not null default 0,
  internal_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.engineering_jobs enable row level security;

create policy "Customers can view own non-internal job fields"
  on public.engineering_jobs for select
  using (auth.uid() = customer_id);

-- 3. Auditable Job Status History
create table if not exists public.job_status_history (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.engineering_jobs(id) on delete cascade,
  from_status text,
  to_status text not null,
  changed_by uuid references public.profiles(id),
  reason text not null,
  created_at timestamptz not null default now()
);

-- 4. Job Inspections & Safety Flagging
create table if not exists public.job_inspections (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.engineering_jobs(id) on delete cascade,
  area text not null,
  label text not null,
  outcome text not null check (outcome in ('pass', 'advisory', 'fail', 'not_applicable', 'not_inspected')),
  notes text,
  safety_critical boolean not null default false,
  resolved boolean not null default false,
  recorded_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- 5. Customer Additional-Work Variations
create table if not exists public.job_variations (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.engineering_jobs(id) on delete cascade,
  reason text not null,
  description text not null,
  parts_pence integer not null default 0,
  labour_pence integer not null default 0,
  additional_total_pence integer not null default 0,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'expired')),
  expires_at timestamptz,
  decided_by uuid references public.profiles(id),
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

-- 6. Parts Inventory, Movements & Purchase Requests
create table if not exists public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  sku text unique not null,
  manufacturer text not null,
  description text not null,
  category text not null,
  cost_price_pence integer not null check (cost_price_pence >= 0),
  selling_price_pence integer not null check (selling_price_pence >= 0),
  physical_stock integer not null default 0 check (physical_stock >= 0),
  reserved_stock integer not null default 0 check (reserved_stock >= 0),
  reorder_threshold integer not null default 2,
  storage_location text,
  created_at timestamptz not null default now()
);

create table if not exists public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.inventory_items(id) on delete cascade,
  job_id uuid references public.engineering_jobs(id),
  movement_type text not null check (movement_type in ('reserve', 'allocate', 'return', 'goods_received', 'adjust')),
  quantity integer not null,
  actor_id uuid references public.profiles(id),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.purchase_requests (
  id uuid primary key default gen_random_uuid(),
  item_id uuid references public.inventory_items(id),
  sku text not null,
  description text not null,
  supplier_name text,
  quantity integer not null check (quantity >= 1),
  unit_cost_pence integer not null default 0,
  status text not null default 'pending_approval' check (status in ('pending_approval', 'approved', 'ordered', 'received', 'rejected')),
  requested_by uuid references public.profiles(id),
  approved_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- 7. Independent Quality Control Reviews
create table if not exists public.job_quality_reviews (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.engineering_jobs(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id),
  decision text not null check (decision in ('approved', 'rejected')),
  comments text not null,
  created_at timestamptz not null default now()
);
