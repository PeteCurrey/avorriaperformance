-- Durable inbox for bookings, business enquiries and Care interest from the public site.
-- Written and read by the server only (service_role); no browser access.
create table if not exists public.intake_requests (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('booking', 'enquiry', 'care_interest')),
  reference text not null unique,
  status text not null default 'new' check (status in ('new', 'contacted', 'confirmed', 'closed')),
  payload jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists intake_requests_status_created_idx
  on public.intake_requests (status, created_at desc);

alter table public.intake_requests enable row level security;

revoke all on public.intake_requests from anon, authenticated;
grant usage on schema public to service_role;
grant select, insert, update, delete on public.intake_requests to service_role;
