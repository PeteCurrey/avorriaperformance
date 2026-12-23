-- Staff accounts, jobs, site settings, events, reviews, passports, chats and the activity log
-- for the /admin area. One table of JSON records keyed by collection and id.
-- Written and read by the server only (service_role); no browser access.
create table if not exists public.control_records (
  collection text not null check (collection in
    ('staff', 'jobs', 'settings', 'events', 'reviews', 'passports', 'chats', 'audit')),
  id text not null,
  data jsonb not null,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (collection, id)
);

create index if not exists control_records_recent_idx
  on public.control_records (collection, created_at desc);

alter table public.control_records enable row level security;

revoke all on public.control_records from anon, authenticated;
grant usage on schema public to service_role;
grant select, insert, update, delete on public.control_records to service_role;
