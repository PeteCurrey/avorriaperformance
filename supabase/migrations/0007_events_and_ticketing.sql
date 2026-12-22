-- Avorria Migration 0007: Events, Ticketing, QR Check-in, Waitlist, Feedback & Costs
-- Additive, non-destructive extension of 0001–0006. Do not apply remotely without approval.

-- 1. Extend events with venue, schedule, status, requirements & costs
alter table public.events
  add column if not exists venue text,
  add column if not exists address text,
  add column if not exists postcode text,
  add column if not exists end_date timestamptz,
  add column if not exists registration_opens_at timestamptz,
  add column if not exists registration_closes_at timestamptz,
  add column if not exists status text not null default 'published' check (status in ('draft', 'published', 'registration_open', 'sold_out', 'cancelled', 'completed', 'archived')),
  add column if not exists skill_requirement text,
  add column if not exists equipment_requirement text,
  add column if not exists accessibility_notes text,
  add column if not exists cancellation_policy text,
  add column if not exists organiser_ids jsonb not null default '[]'::jsonb,
  add column if not exists direct_cost_pence integer not null default 0;

-- 2. Ticket Types
create table if not exists public.event_ticket_types (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  name text not null,
  price_pence integer not null check (price_pence >= 0),
  member_discount_percent integer not null default 0,
  capacity integer not null check (capacity >= 1),
  member_only boolean not null default false,
  early_bird_until timestamptz,
  created_at timestamptz not null default now()
);

-- 3. Extend event_registrations with ticketing, payment, QR & passport linkage
alter table public.event_registrations
  add column if not exists ticket_type_id uuid references public.event_ticket_types(id),
  add column if not exists quantity integer not null default 1 check (quantity >= 1),
  add column if not exists price_paid_pence integer not null default 0,
  add column if not exists discount_applied_pence integer not null default 0,
  add column if not exists payment_status text not null default 'free' check (payment_status in ('free', 'pending', 'paid', 'failed', 'refunded')),
  add column if not exists ticket_code text unique,
  add column if not exists passport_id text,
  add column if not exists checked_in_at timestamptz,
  add column if not exists checked_in_by uuid references public.profiles(id);

-- 4. Post-Event Feedback (Separate from Verified Technician Service Records)
create table if not exists public.event_feedback (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  rating integer not null check (rating >= 1 and rating <= 5),
  comments text,
  technical_issue_noted text,
  created_at timestamptz not null default now()
);

alter table public.event_feedback enable row level security;

create policy "Users can view own event feedback"
  on public.event_feedback for select
  using (auth.uid() = user_id);

-- 5. Corporate & Group Event Enquiries
create table if not exists public.corporate_event_enquiries (
  id uuid primary key default gen_random_uuid(),
  organisation_name text not null,
  contact_name text not null,
  contact_email text not null,
  event_category text not null,
  estimated_participants integer not null,
  preferred_date date,
  requirements text not null,
  status text not null default 'received' check (status in ('received', 'quoted', 'approved', 'declined')),
  created_at timestamptz not null default now()
);
