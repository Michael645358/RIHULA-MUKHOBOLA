-- RIHULA V3 stability/security migration
-- Apply AFTER uploading the matching frontend release from this ZIP.
-- This migration does not delete member, contribution, withdrawal, or payment rows.

begin;

-- Store the authenticated sender ID so own-message deletion can be enforced server-side.
alter table public.messages
  add column if not exists sender_auth_id uuid references auth.users(id) on delete set null,
  add column if not exists audio_url text;
create index if not exists messages_sender_auth_id_idx on public.messages(sender_auth_id);

-- The existing member dashboard records voice notes in this bucket. The live
-- project did not yet have the bucket or its storage policies.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('voice-notes', 'voice-notes', true, 10485760, array['audio/webm'])
on conflict (id) do update
set public = true, file_size_limit = 10485760, allowed_mime_types = array['audio/webm'];

drop policy if exists "RIHULA voice notes public read" on storage.objects;
create policy "RIHULA voice notes public read"
on storage.objects for select to anon, authenticated
using (bucket_id = 'voice-notes');

drop policy if exists "RIHULA members upload own voice notes" on storage.objects;
create policy "RIHULA members upload own voice notes"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'voice-notes'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1 from public.members m
    where m.auth_id = (select auth.uid())
      and (m.is_member = true or m.is_admin = true)
      and lower(coalesce(m.status, 'active')) in ('active', 'approved')
  )
);

drop policy if exists "RIHULA members update own voice notes" on storage.objects;
create policy "RIHULA members update own voice notes"
on storage.objects for update to authenticated
using (bucket_id = 'voice-notes' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'voice-notes' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "RIHULA members delete own voice notes" on storage.objects;
create policy "RIHULA members delete own voice notes"
on storage.objects for delete to authenticated
using (bucket_id = 'voice-notes' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Remove only exact duplicate/covered permissive policies confirmed in the live audit.
drop policy if exists "Admins read activity logs" on public.activity_logs;
drop policy if exists "Members read own profile" on public.members;
drop policy if exists members_update_own on public.members;
drop policy if exists "Members manage own notification state" on public.notifications;
drop policy if exists "Members read own withdrawals" on public.withdrawals;

-- Consolidate equivalent policy predicates and cache auth helper calls per statement.
drop policy if exists members_select_own on public.members;
create policy members_select_own on public.members
for select to authenticated
using (auth_id = (select auth.uid()) or (select public.is_rihula_admin()));

drop policy if exists "Members update own profile" on public.members;
create policy "Members update own profile" on public.members
for update to authenticated
using (auth_id = (select auth.uid()) or (select public.is_rihula_admin()))
with check (auth_id = (select auth.uid()) or (select public.is_rihula_admin()));

drop policy if exists contributions_select_own on public.contributions;
create policy contributions_select_own on public.contributions
for select to authenticated
using (
  member_phone = (
    select m.phone from public.members m
    where m.auth_id = (select auth.uid())
    limit 1
  )
  or (select public.is_rihula_admin())
);

drop policy if exists pending_contributions_insert_own on public.pending_contributions;
create policy pending_contributions_insert_own on public.pending_contributions
for insert to authenticated
with check (
  member_phone = (
    select m.phone from public.members m
    where m.auth_id = (select auth.uid())
    limit 1
  )
  and status = 'Pending'
);

drop policy if exists pending_contributions_select_own on public.pending_contributions;
create policy pending_contributions_select_own on public.pending_contributions
for select to authenticated
using (
  member_phone = (
    select m.phone from public.members m
    where m.auth_id = (select auth.uid())
    limit 1
  )
  or (select public.is_rihula_admin())
);

drop policy if exists withdrawals_select_own on public.withdrawals;
create policy withdrawals_select_own on public.withdrawals
for select to authenticated
using (
  member_phone = (
    select m.phone from public.members m
    where m.auth_id = (select auth.uid())
    limit 1
  )
  or (select public.is_rihula_admin())
);

-- Supabase identified these two activity-log indexes as identical.
drop index if exists public.activity_logs_admin_idx;

-- Public homepage exposes aggregate totals only; include both approved and active members.
create or replace function public.get_public_association_stats()
returns json
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  total_members bigint;
  total_online bigint;
  total_contributions numeric;
begin
  select count(*) into total_members
  from public.members
  where coalesce(is_member, true) = true
    and pg_catalog.lower(coalesce(status, '')) in ('active', 'approved');

  select count(*) into total_online
  from public.members
  where coalesce(is_member, true) = true
    and pg_catalog.lower(coalesce(status, '')) in ('active', 'approved')
    and online = true;

  select coalesce(sum(amount), 0)::numeric into total_contributions
  from public.contributions;

  return pg_catalog.json_build_object(
    'total_members', total_members,
    'total_online', total_online,
    'total_contributions', total_contributions
  );
end;
$function$;
revoke all on function public.get_public_association_stats() from public;
grant execute on function public.get_public_association_stats() to anon, authenticated;

-- Member-facing presence list returns no phone numbers or exact last-seen timestamps.
create or replace function public.get_public_member_presence()
returns table(name text, photo_url text, online boolean, last_seen timestamptz, role text)
language sql
stable
security definer
set search_path = ''
as $function$
  select coalesce(m.name, 'Member') as name,
         m.photo_url,
         (coalesce(m.online, false) = true and m.last_seen >= (pg_catalog.now() - interval '5 minutes')) as online,
         m.last_seen,
         m.role
  from public.members m
  where coalesce(m.is_member, true) = true
    and pg_catalog.lower(coalesce(m.status, 'active')) in ('active', 'approved')
  order by m.name asc;
$function$;
revoke all on function public.get_public_member_presence() from public, anon;
grant execute on function public.get_public_member_presence() to authenticated;

-- Existing full finance leaderboard includes member phone numbers and per-member totals.
-- Restrict that detailed result to authenticated RIHULA administrators only.
create or replace function public.get_finance_leaderboard()
returns table(
  member_id bigint,
  name text,
  phone text,
  total_contributions numeric,
  total_withdrawals numeric,
  net_savings numeric,
  member_rank bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null or not public.is_rihula_admin() then
    raise exception 'Administrator access required.';
  end if;

  return query
  with member_phone_keys as (
    select m.id, m.name, m.phone,
      case when pg_catalog.regexp_replace(coalesce(m.phone, ''), '[^0-9]', '', 'g') like '254%'
        then '0' || pg_catalog.substring(pg_catalog.regexp_replace(coalesce(m.phone, ''), '[^0-9]', '', 'g') from 4)
        else pg_catalog.regexp_replace(coalesce(m.phone, ''), '[^0-9]', '', 'g') end as phone_key
    from public.members m
  ), contribution_totals as (
    select case when pg_catalog.regexp_replace(coalesce(c.member_phone, ''), '[^0-9]', '', 'g') like '254%'
      then '0' || pg_catalog.substring(pg_catalog.regexp_replace(coalesce(c.member_phone, ''), '[^0-9]', '', 'g') from 4)
      else pg_catalog.regexp_replace(coalesce(c.member_phone, ''), '[^0-9]', '', 'g') end as phone_key,
      sum(c.amount)::numeric as total_contributions
    from public.contributions c group by 1
  ), withdrawal_totals as (
    select case when pg_catalog.regexp_replace(coalesce(w.member_phone, ''), '[^0-9]', '', 'g') like '254%'
      then '0' || pg_catalog.substring(pg_catalog.regexp_replace(coalesce(w.member_phone, ''), '[^0-9]', '', 'g') from 4)
      else pg_catalog.regexp_replace(coalesce(w.member_phone, ''), '[^0-9]', '', 'g') end as phone_key,
      sum(w.amount)::numeric as total_withdrawals
    from public.withdrawals w group by 1
  ), finance as (
    select m.id as member_id, m.name, m.phone,
      coalesce(c.total_contributions, 0)::numeric as total_contributions,
      coalesce(w.total_withdrawals, 0)::numeric as total_withdrawals
    from member_phone_keys m
    left join contribution_totals c on c.phone_key = m.phone_key
    left join withdrawal_totals w on w.phone_key = m.phone_key
  )
  select f.member_id, f.name, f.phone, f.total_contributions, f.total_withdrawals,
    (f.total_contributions - f.total_withdrawals)::numeric as net_savings,
    pg_catalog.rank() over (order by (f.total_contributions - f.total_withdrawals) desc)::bigint as member_rank
  from finance f
  order by net_savings desc, f.name asc;
end;
$function$;
revoke all on function public.get_finance_leaderboard() from public, anon;
grant execute on function public.get_finance_leaderboard() to authenticated;

-- Member-facing leaderboard deliberately omits phone numbers and gross in/out totals.
create or replace function public.get_public_finance_leaderboard()
returns table(member_name text, net_savings numeric, member_rank bigint)
language sql
stable
security definer
set search_path = ''
as $function$
  with member_phone_keys as (
    select m.name,
      case when pg_catalog.regexp_replace(coalesce(m.phone, ''), '[^0-9]', '', 'g') like '254%'
        then '0' || pg_catalog.substring(pg_catalog.regexp_replace(coalesce(m.phone, ''), '[^0-9]', '', 'g') from 4)
        else pg_catalog.regexp_replace(coalesce(m.phone, ''), '[^0-9]', '', 'g') end as phone_key
    from public.members m
    where coalesce(m.is_member, true) = true
      and pg_catalog.lower(coalesce(m.status, 'active')) not in ('pending','blocked','suspended','inactive','rejected')
  ), contribution_totals as (
    select case when pg_catalog.regexp_replace(coalesce(c.member_phone, ''), '[^0-9]', '', 'g') like '254%'
      then '0' || pg_catalog.substring(pg_catalog.regexp_replace(coalesce(c.member_phone, ''), '[^0-9]', '', 'g') from 4)
      else pg_catalog.regexp_replace(coalesce(c.member_phone, ''), '[^0-9]', '', 'g') end as phone_key,
      sum(c.amount)::numeric as total_contributions
    from public.contributions c group by 1
  ), withdrawal_totals as (
    select case when pg_catalog.regexp_replace(coalesce(w.member_phone, ''), '[^0-9]', '', 'g') like '254%'
      then '0' || pg_catalog.substring(pg_catalog.regexp_replace(coalesce(w.member_phone, ''), '[^0-9]', '', 'g') from 4)
      else pg_catalog.regexp_replace(coalesce(w.member_phone, ''), '[^0-9]', '', 'g') end as phone_key,
      sum(w.amount)::numeric as total_withdrawals
    from public.withdrawals w group by 1
  ), finance as (
    select m.name,
      greatest(coalesce(c.total_contributions, 0) - coalesce(w.total_withdrawals, 0), 0)::numeric as net_savings
    from member_phone_keys m
    left join contribution_totals c on c.phone_key = m.phone_key
    left join withdrawal_totals w on w.phone_key = m.phone_key
  )
  select f.name as member_name, f.net_savings,
    pg_catalog.rank() over (order by f.net_savings desc)::bigint as member_rank
  from finance f
  order by f.net_savings desc, f.name asc;
$function$;
revoke all on function public.get_public_finance_leaderboard() from public, anon;
grant execute on function public.get_public_finance_leaderboard() to anon, authenticated;

commit;
