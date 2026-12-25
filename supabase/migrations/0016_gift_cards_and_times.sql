-- Gift cards, and short holds on a time while someone books it. Run after 0015. Safe to run twice.
alter table public.control_records drop constraint if exists control_records_collection_check;
alter table public.control_records add constraint control_records_collection_check check (collection in
  ('staff', 'jobs', 'settings', 'events', 'reviews', 'passports', 'chats', 'audit',
   'clients', 'photos', 'stock', 'vanchecks', 'tags', 'faults', 'offers', 'optouts', 'gifts', 'holds'));

-- Finds a gift card by its code. Unique, so two cards can never share one.
create unique index if not exists control_records_gift_code_idx
  on public.control_records ((data ->> 'code')) where collection = 'gifts';

-- Lets the Settings page tell that this file has been run.
insert into public.control_records (collection, id, data) values ('settings', 'schema', '{"version": 16}')
  on conflict (collection, id) do update set data = excluded.data;
