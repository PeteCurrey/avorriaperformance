-- Avorria Migration 0011: SECURITY DEFINER Execution Restriction, search_path Lock & Remaining Policies
-- Remediates Supabase Security Advisor findings (0008, 0011, 0028, 0029) discovered on srwnksmwmnctpuntsdxf.
-- Additive, non-destructive. Do not apply remotely without explicit owner approval.

-- 1. Lock search_path on all SECURITY DEFINER operational & financial functions
alter function public.schedule_engineering_job(uuid, uuid, uuid, date, text, uuid)
  set search_path = public;

alter function public.allocate_inventory_to_job(uuid, uuid, integer, uuid, text)
  set search_path = public;

alter function public.reconcile_goods_received(uuid, uuid)
  set search_path = public;

alter function public.post_financial_ledger_entry(text, text, text, text, uuid, uuid, integer, integer, integer, integer, integer, integer, boolean)
  set search_path = public;

-- 2. Revoke public/anon/authenticated RPC execution on privileged SECURITY DEFINER functions
-- Only server-side service_role (and postgres) may invoke these directly.
revoke execute on function public.schedule_engineering_job(uuid, uuid, uuid, date, text, uuid) from public, anon, authenticated;
grant execute on function public.schedule_engineering_job(uuid, uuid, uuid, date, text, uuid) to service_role;

revoke execute on function public.allocate_inventory_to_job(uuid, uuid, integer, uuid, text) from public, anon, authenticated;
grant execute on function public.allocate_inventory_to_job(uuid, uuid, integer, uuid, text) to service_role;

revoke execute on function public.reconcile_goods_received(uuid, uuid) from public, anon, authenticated;
grant execute on function public.reconcile_goods_received(uuid, uuid) to service_role;

revoke execute on function public.post_financial_ledger_entry(text, text, text, text, uuid, uuid, integer, integer, integer, integer, integer, integer, boolean) from public, anon, authenticated;
grant execute on function public.post_financial_ledger_entry(text, text, text, text, uuid, uuid, integer, integer, integer, integer, integer, integer, boolean) to service_role;

-- Note: is_admin() is used inside RLS USING (...) expressions; revoke anon execution only.
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated, service_role;

-- 3. Explicit RLS policies for remaining 0001/0002 tables flagged by Advisor 0008
create policy "Users can view own AI diagnostic logs"
  on public.ai_diagnostic_logs for select
  using (auth.uid() = user_id or public.is_admin());

create policy "Only admins can view audit logs"
  on public.audit_logs for select
  using (public.is_admin());

create policy "Organisation members and admins can manage fleet defects"
  on public.fleet_defects for all
  using (
    exists (
      select 1 from public.organisation_members m
      where m.organisation_id = fleet_defects.fleet_id
        and m.user_id = auth.uid()
    )
    or public.is_admin()
  );
