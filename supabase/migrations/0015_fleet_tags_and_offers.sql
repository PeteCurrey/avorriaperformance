-- Fleet tags, fault reports, service offers and reminder opt-outs. Run after 0014. Safe to run twice.
alter table public.control_records drop constraint if exists control_records_collection_check;
alter table public.control_records add constraint control_records_collection_check check (collection in
  ('staff', 'jobs', 'settings', 'events', 'reviews', 'passports', 'chats', 'audit',
   'clients', 'photos', 'stock', 'vanchecks', 'tags', 'faults', 'offers', 'optouts'));

-- Finds one fleet's faults, one visit's faults and one shared day without reading everything.
create index if not exists control_records_fault_client_idx
  on public.control_records ((data ->> 'clientId')) where collection = 'faults';
create index if not exists control_records_fault_job_idx
  on public.control_records ((data ->> 'jobRef')) where collection = 'faults';
create index if not exists control_records_offer_email_idx
  on public.control_records ((data -> 'customer' ->> 'email')) where collection = 'offers';
create index if not exists control_records_street_idx
  on public.control_records ((data ->> 'streetCode')) where collection = 'jobs';

-- Lets the Settings page tell that this file has been run.
insert into public.control_records (collection, id, data) values ('settings', 'schema', '{"version": 15}')
  on conflict (collection, id) do update set data = excluded.data;
