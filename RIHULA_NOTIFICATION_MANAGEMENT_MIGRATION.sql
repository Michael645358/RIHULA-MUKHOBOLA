-- RIHULA notification management: soft-delete and member-scoped permissions.
-- Run in Supabase SQL Editor after backing up the project.
-- This preserves notification rows; it does not delete financial records.

begin;

alter table public.notifications
  add column if not exists deleted_at timestamptz;

create index if not exists notifications_recipient_visible_created_idx
  on public.notifications(recipient_auth_id, created_at desc)
  where deleted_at is null;

-- Members may change only read_at and deleted_at on their own notification rows.
-- Admin read access remains governed by the existing SELECT policy.
drop policy if exists "Members manage own notification state" on public.notifications;
create policy "Members manage own notification state"
  on public.notifications
  for update
  to authenticated
  using (recipient_auth_id = (select auth.uid()))
  with check (recipient_auth_id = (select auth.uid()));

revoke update on public.notifications from anon, authenticated;
grant update(read_at, deleted_at) on public.notifications to authenticated;

commit;
