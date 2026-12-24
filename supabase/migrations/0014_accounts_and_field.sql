-- Client accounts, visit photos, stock and van checks. Run after 0013. Safe to run twice.
alter table public.control_records drop constraint if exists control_records_collection_check;
alter table public.control_records add constraint control_records_collection_check check (collection in
  ('staff', 'jobs', 'settings', 'events', 'reviews', 'passports', 'chats', 'audit',
   'clients', 'photos', 'stock', 'vanchecks'));

-- Finds one customer's visits and Passports without reading everyone's.
create index if not exists control_records_customer_email_idx
  on public.control_records ((data -> 'customer' ->> 'email')) where collection = 'jobs';
create index if not exists control_records_owner_email_idx
  on public.control_records ((data ->> 'ownerEmail')) where collection = 'passports';

-- Lets the Settings page tell that this file has been run.
insert into public.control_records (collection, id, data) values ('settings', 'schema', '{"version": 14}')
  on conflict (collection, id) do update set data = excluded.data;
