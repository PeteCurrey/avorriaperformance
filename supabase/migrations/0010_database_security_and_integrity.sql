-- Avorria Migration 0010: Database Security, RLS Hardening, Atomic Concurrency & Import Audit
-- Additive, non-destructive extension of 0001–0009. Do not apply remotely without explicit approval.

-- 0. Non-recursive admin helper (fixes infinite recursion in 0001 "Admins can view all profiles" policy)
create or replace function public.is_admin() returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

drop policy if exists "Admins can view all profiles" on public.profiles;
create policy "Admins can view all profiles"
  on public.profiles for select
  using (public.is_admin());

-- 1. Inventory schema hardening (ordered_stock + movement idempotency)
alter table public.inventory_items
  add column if not exists ordered_stock integer not null default 0 check (ordered_stock >= 0);

alter table public.inventory_movements
  add column if not exists idempotency_key text unique;

-- 2. Partial unique indexes for anti-double-booking across active jobs
create unique index if not exists idx_engineering_jobs_engineer_slot
  on public.engineering_jobs (assigned_engineer_id, scheduled_date, scheduled_window)
  where assigned_engineer_id is not null
    and scheduled_date is not null
    and scheduled_window is not null
    and status not in ('completed', 'closed', 'cancelled');

create unique index if not exists idx_engineering_jobs_resource_slot
  on public.engineering_jobs (resource_id, scheduled_date, scheduled_window)
  where resource_id is not null
    and scheduled_date is not null
    and scheduled_window is not null
    and status not in ('completed', 'closed', 'cancelled');

-- 3. RLS enablement on all remaining 0004, 0006, 0007, 0008 tables
alter table public.membership_plans_config enable row level security;
alter table public.service_plans_config enable row level security;
alter table public.promotional_codes enable row level security;
alter table public.stripe_webhook_events enable row level security;

alter table public.fleet_asset_movements enable row level security;
alter table public.fleet_service_requests enable row level security;
alter table public.fleet_notifications enable row level security;

alter table public.event_ticket_types enable row level security;
alter table public.corporate_event_enquiries enable row level security;

alter table public.workshop_resources enable row level security;
alter table public.job_status_history enable row level security;
alter table public.job_inspections enable row level security;
alter table public.job_variations enable row level security;
alter table public.inventory_items enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.purchase_requests enable row level security;
alter table public.job_quality_reviews enable row level security;

-- 4. Explicit role- and organisation-scoped policies
create policy "Public can read active membership plans"
  on public.membership_plans_config for select
  using (active = true);

create policy "Public can read active service plans"
  on public.service_plans_config for select
  using (active = true);

create policy "Only admins can manage promotional codes"
  on public.promotional_codes for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

create policy "Only admins can view stripe webhook events"
  on public.stripe_webhook_events for select
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

create policy "Organisation members can view own fleet movements"
  on public.fleet_asset_movements for select
  using (
    exists (
      select 1 from public.organisation_members m
      where m.organisation_id = fleet_asset_movements.organisation_id
        and m.user_id = auth.uid()
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "Organisation members can manage own fleet service requests"
  on public.fleet_service_requests for all
  using (
    exists (
      select 1 from public.organisation_members m
      where m.organisation_id = fleet_service_requests.organisation_id
        and m.user_id = auth.uid()
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "Organisation members can view own fleet notifications"
  on public.fleet_notifications for select
  using (
    exists (
      select 1 from public.organisation_members m
      where m.organisation_id = fleet_notifications.organisation_id
        and m.user_id = auth.uid()
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "Public can view ticket types for published events"
  on public.event_ticket_types for select
  using (
    exists (
      select 1 from public.events e
      where e.id = event_ticket_types.event_id and e.published = true
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "Authenticated users can submit corporate enquiries"
  on public.corporate_event_enquiries for insert
  with check (auth.uid() is not null);

create policy "Only admins can view corporate enquiries"
  on public.corporate_event_enquiries for select
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

create policy "Technicians and admins can view workshop resources"
  on public.workshop_resources for select
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('technician', 'admin')));

create policy "Admins and assigned technicians can manage jobs"
  on public.engineering_jobs for all
  using (
    assigned_engineer_id = auth.uid()
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "Authorised users can view job status history"
  on public.job_status_history for select
  using (
    exists (
      select 1 from public.engineering_jobs j
      where j.id = job_status_history.job_id
        and (j.customer_id = auth.uid() or j.assigned_engineer_id = auth.uid())
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "Authorised users can view job inspections"
  on public.job_inspections for select
  using (
    exists (
      select 1 from public.engineering_jobs j
      where j.id = job_inspections.job_id
        and (j.customer_id = auth.uid() or j.assigned_engineer_id = auth.uid())
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "Customers and operations can view job variations"
  on public.job_variations for select
  using (
    exists (
      select 1 from public.engineering_jobs j
      where j.id = job_variations.job_id
        and (j.customer_id = auth.uid() or j.assigned_engineer_id = auth.uid())
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "Customers can decide own pending job variations"
  on public.job_variations for update
  using (
    exists (
      select 1 from public.engineering_jobs j
      where j.id = job_variations.job_id and j.customer_id = auth.uid()
    )
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

create policy "Technicians and admins can view inventory items"
  on public.inventory_items for select
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('technician', 'admin')));

create policy "Only admins can modify inventory items"
  on public.inventory_items for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

create policy "Technicians and admins can view inventory movements"
  on public.inventory_movements for select
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('technician', 'admin')));

create policy "Technicians and admins can view purchase requests"
  on public.purchase_requests for select
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('technician', 'admin')));

create policy "Only admins can approve purchase requests"
  on public.purchase_requests for update
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

create policy "Technicians and admins can view quality reviews"
  on public.job_quality_reviews for select
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('technician', 'admin')));

-- 5. Transactional Postgres Functions for Concurrency & Financial Integrity

-- 5a. Atomic job scheduling (relies on partial unique indexes + row lock)
create or replace function public.schedule_engineering_job(
  p_job_id uuid,
  p_engineer_id uuid,
  p_resource_id uuid,
  p_scheduled_date date,
  p_scheduled_window text,
  p_actor_id uuid
) returns public.engineering_jobs
language plpgsql
security definer
as $$
declare
  v_job public.engineering_jobs;
begin
  select * into v_job from public.engineering_jobs where id = p_job_id for update;
  if not found then
    raise exception 'Engineering job not found';
  end if;

  update public.engineering_jobs
  set assigned_engineer_id = p_engineer_id,
      resource_id = p_resource_id,
      scheduled_date = p_scheduled_date,
      scheduled_window = p_scheduled_window,
      status = case when status in ('request_received', 'awaiting_review', 'ready_to_schedule') then 'scheduled' else status end,
      updated_at = now()
  where id = p_job_id
  returning * into v_job;

  insert into public.job_status_history (job_id, from_status, to_status, changed_by, reason)
  values (p_job_id, v_job.status, 'scheduled', p_actor_id, 'Scheduled via transactional slot lock');

  return v_job;
end;
$$;

-- 5b. Atomic inventory allocation with SELECT FOR UPDATE & idempotency
create or replace function public.allocate_inventory_to_job(
  p_item_id uuid,
  p_job_id uuid,
  p_quantity integer,
  p_actor_id uuid,
  p_idempotency_key text
) returns public.inventory_items
language plpgsql
security definer
as $$
declare
  v_item public.inventory_items;
  v_existing_mov uuid;
begin
  if p_quantity <= 0 then
    raise exception 'Allocation quantity must be positive';
  end if;

  if p_idempotency_key is not null then
    select id into v_existing_mov from public.inventory_movements where idempotency_key = p_idempotency_key;
    if found then
      select * into v_item from public.inventory_items where id = p_item_id;
      return v_item;
    end if;
  end if;

  select * into v_item from public.inventory_items where id = p_item_id for update;
  if not found then
    raise exception 'Inventory item not found';
  end if;

  if (v_item.physical_stock - v_item.reserved_stock) < p_quantity then
    raise exception 'Insufficient available stock for SKU %', v_item.sku;
  end if;

  update public.inventory_items
  set physical_stock = physical_stock - p_quantity
  where id = p_item_id
  returning * into v_item;

  insert into public.inventory_movements (item_id, job_id, movement_type, quantity, actor_id, idempotency_key, notes)
  values (p_item_id, p_job_id, 'allocate', p_quantity, p_actor_id, p_idempotency_key, 'Atomic job allocation');

  update public.engineering_jobs
  set parts_cost_pence = parts_cost_pence + (v_item.cost_price_pence * p_quantity),
      parts_revenue_pence = parts_revenue_pence + (v_item.selling_price_pence * p_quantity),
      updated_at = now()
  where id = p_job_id;

  return v_item;
end;
$$;

-- 5c. Atomic goods-received reconciliation
create or replace function public.reconcile_goods_received(
  p_purchase_request_id uuid,
  p_actor_id uuid
) returns public.purchase_requests
language plpgsql
security definer
as $$
declare
  v_po public.purchase_requests;
begin
  select * into v_po from public.purchase_requests where id = p_purchase_request_id for update;
  if not found then
    raise exception 'Purchase request not found';
  end if;
  if v_po.status = 'received' then
    return v_po;
  end if;
  if v_po.status not in ('approved', 'ordered') then
    raise exception 'Purchase request % cannot be received from status %', v_po.id, v_po.status;
  end if;

  update public.purchase_requests
  set status = 'received'
  where id = p_purchase_request_id
  returning * into v_po;

  if v_po.item_id is not null then
    update public.inventory_items
    set physical_stock = physical_stock + v_po.quantity,
        ordered_stock = greatest(0, ordered_stock - v_po.quantity)
    where id = v_po.item_id;

    insert into public.inventory_movements (item_id, movement_type, quantity, actor_id, idempotency_key, notes)
    values (v_po.item_id, 'goods_received', v_po.quantity, p_actor_id, 'po-received:' || v_po.id::text, 'PO goods received');
  end if;

  return v_po;
end;
$$;

-- 5d. Idempotent financial ledger posting (supports partial refunds & instalments)
create or replace function public.post_financial_ledger_entry(
  p_idempotency_key text,
  p_channel text,
  p_entry_type text,
  p_reference_id text,
  p_customer_id uuid,
  p_organisation_id uuid,
  p_gross_pence integer,
  p_discount_pence integer,
  p_refund_pence integer,
  p_vat_pence integer,
  p_net_pence integer,
  p_cogs_pence integer,
  p_collected boolean
) returns uuid
language plpgsql
security definer
as $$
declare
  v_id uuid;
begin
  insert into public.financial_ledger_entries (
    idempotency_key, channel, entry_type, reference_id,
    customer_id, organisation_id, gross_pence, discount_pence,
    refund_pence, vat_pence, net_pence, cogs_pence, collected
  ) values (
    p_idempotency_key, p_channel, p_entry_type, p_reference_id,
    p_customer_id, p_organisation_id, p_gross_pence, p_discount_pence,
    p_refund_pence, p_vat_pence, p_net_pence, p_cogs_pence, p_collected
  )
  on conflict (idempotency_key) do nothing
  returning id into v_id;

  if v_id is null then
    select id into v_id from public.financial_ledger_entries where idempotency_key = p_idempotency_key;
  end if;

  return v_id;
end;
$$;

-- 6. Legacy JSON Import Audit Trail
create table if not exists public.legacy_import_audit (
  id uuid primary key default gen_random_uuid(),
  source_file text not null,
  source_checksum text not null,
  dry_run boolean not null default true,
  records_scanned integer not null default 0,
  records_imported integer not null default 0,
  orphans_detected integer not null default 0,
  duplicates_skipped integer not null default 0,
  status text not null check (status in ('dry_run_ok', 'imported', 'failed')),
  summary jsonb not null default '{}'::jsonb,
  executed_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

alter table public.legacy_import_audit enable row level security;

create policy "Only admins can view legacy import audit"
  on public.legacy_import_audit for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));
