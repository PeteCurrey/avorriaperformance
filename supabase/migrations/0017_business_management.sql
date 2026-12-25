-- Tasks, sales, quotes, invoices, costs, suppliers, orders, renewals and customer notes. Run after 0016. Safe to run twice.
alter table public.control_records drop constraint if exists control_records_collection_check;
alter table public.control_records add constraint control_records_collection_check check (collection in
  ('staff', 'jobs', 'settings', 'events', 'reviews', 'passports', 'chats', 'audit',
   'clients', 'photos', 'stock', 'vanchecks', 'tags', 'faults', 'offers', 'optouts', 'gifts', 'holds',
   'tasks', 'leads', 'quotes', 'invoices', 'costs', 'suppliers', 'orders', 'renewals', 'crm'));

-- Two invoices can never share a number.
create unique index if not exists control_records_invoice_number_idx
  on public.control_records ((data ->> 'number')) where collection = 'invoices' and data ->> 'number' is not null;

-- Lets the Settings page tell that this file has been run.
insert into public.control_records (collection, id, data) values ('settings', 'schema', '{"version": 17}')
  on conflict (collection, id) do update set data = excluded.data;
