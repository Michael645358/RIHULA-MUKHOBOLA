-- RIHULA AUTHENTICATION SECURITY PATCH
-- Scope: existing-member activation, auth signup trigger, legacy RPC grants,
-- and pinned search paths for the four functions flagged by the advisor.
-- This migration does not delete members, contributions, withdrawals,
-- announcements, or any other association records.
-- Review this file before applying it to the production project.

begin;

-- 1) Stop auth signup from automatically linking an existing member by phone.
--    Legacy activation signups are deliberately left unlinked until the
--    activate_old_member RPC verifies the old password.
--    Normal new signups still create a new member profile as before.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_name text;
  v_phone text;
  v_phone_digits text;
  v_email text;
begin
  v_name := pg_catalog.btrim(coalesce(
    new.raw_user_meta_data->>'name',
    concat_ws(' ', new.raw_user_meta_data->>'first_name', new.raw_user_meta_data->>'last_name'),
    'New Member'
  ));
  v_phone := pg_catalog.btrim(coalesce(new.raw_user_meta_data->>'phone', new.phone, ''));
  v_phone_digits := pg_catalog.regexp_replace(v_phone, '[^0-9]', '', 'g');
  v_email := pg_catalog.lower(pg_catalog.btrim(coalesce(new.email, '')));

  -- Already linked to this exact Auth identity: leave it unchanged.
  if exists (
    select 1 from public.members m
    where m.auth_id = new.id or m.auth_user_id = new.id
  ) then
    return new;
  end if;

  -- Activation flow is verified separately by activate_old_member.
  -- Do not create a duplicate profile or link by phone in this trigger.
  if coalesce(new.raw_user_meta_data->>'rihula_flow', '') = 'legacy_activation' then
    return new;
  end if;

  -- Existing phone/email records must use the protected activation path.
  if (v_phone_digits <> '' and exists (
        select 1 from public.members m
        where m.auth_id is distinct from new.id
          and m.auth_user_id is distinct from new.id
          and pg_catalog.regexp_replace(coalesce(m.phone::text, ''), '[^0-9]', '', 'g') = v_phone_digits
      ))
     or (v_email <> '' and exists (
        select 1 from public.members m
        where m.auth_id is distinct from new.id
          and m.auth_user_id is distinct from new.id
          and pg_catalog.lower(pg_catalog.btrim(coalesce(m.email, ''))) = v_email
      )) then
    raise exception 'An existing RIHULA member record uses this phone or email. Use the existing-member activation process.';
  end if;

  insert into public.members (
    auth_id, auth_user_id, name, phone, email, role, status,
    password_set, is_admin, is_member, online, created_at, updated_at
  ) values (
    new.id, new.id, nullif(v_name, ''), nullif(v_phone, ''),
    nullif(v_email, ''), 'member', 'pending', true, false, true,
    false, pg_catalog.now(), pg_catalog.now()
  );

  return new;
end;
$function$;

-- 2) Replace activation RPC with identity-bound verification.
--    The supplied Auth UUID must exist and its email + activation metadata
--    must match the request. The legacy password is checked against the
--    exact unlinked member record before any account link is made.
create or replace function public.activate_old_member(
  p_phone text,
  p_old_password text,
  p_email text,
  p_auth_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_phone_digits text;
  v_meta_phone_digits text;
  v_auth_email text;
  v_auth_meta jsonb;
  v_member_id bigint;
begin
  v_phone_digits := pg_catalog.regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  if v_phone_digits = '' or p_auth_id is null or coalesce(p_old_password, '') = '' then
    return pg_catalog.jsonb_build_object('success', false, 'message', 'The activation details could not be verified.');
  end if;

  select pg_catalog.lower(pg_catalog.btrim(coalesce(u.email, ''))), coalesce(u.raw_user_meta_data, '{}'::jsonb)
    into v_auth_email, v_auth_meta
  from auth.users u
  where u.id = p_auth_id;

  if not found then
    return pg_catalog.jsonb_build_object('success', false, 'message', 'The new login account could not be verified.');
  end if;

  v_meta_phone_digits := pg_catalog.regexp_replace(
    coalesce(v_auth_meta->>'phone', ''), '[^0-9]', '', 'g'
  );

  if v_auth_email = ''
     or v_auth_email <> pg_catalog.lower(pg_catalog.btrim(coalesce(p_email, '')))
     or coalesce(v_auth_meta->>'rihula_flow', '') <> 'legacy_activation'
     or v_meta_phone_digits <> v_phone_digits then
    return pg_catalog.jsonb_build_object('success', false, 'message', 'The new login account does not match these activation details.');
  end if;

  -- Never allow one Auth identity to be attached to a different member.
  if exists (
    select 1 from public.members m
    where m.auth_id = p_auth_id or m.auth_user_id = p_auth_id
  ) then
    return pg_catalog.jsonb_build_object('success', false, 'message', 'This login account is already linked to a member.');
  end if;

  select m.id into v_member_id
  from public.members m
  where pg_catalog.regexp_replace(coalesce(m.phone::text, ''), '[^0-9]', '', 'g') = v_phone_digits
    and coalesce(m.password, '') = p_old_password
    and m.auth_id is null
    and m.auth_user_id is null
  order by m.id
  limit 1
  for update;

  if v_member_id is null then
    return pg_catalog.jsonb_build_object('success', false, 'message', 'Existing member details could not be verified, or the account is already linked.');
  end if;

  update public.members
  set auth_id = p_auth_id,
      auth_user_id = p_auth_id,
      email = v_auth_email,
      password = null,
      password_set = true,
      updated_at = pg_catalog.now()
  where id = v_member_id;

  return pg_catalog.jsonb_build_object('success', true, 'message', 'Member activated successfully.');
end;
$function$;

revoke all on function public.activate_old_member(text, text, text, uuid) from public;
grant execute on function public.activate_old_member(text, text, text, uuid) to anon, authenticated;

-- 3) These legacy custom-auth RPCs are not called by the current website
--    frontend, which uses Supabase Auth. Their SECURITY DEFINER versions
--    allowed unauthenticated login/profile data access and password changes.
revoke all on function public.rihula_custom_register(text, text, text, text) from public, anon, authenticated;
revoke all on function public.rihula_custom_login(text, text) from public, anon, authenticated;
revoke all on function public.rihula_custom_change_password(bigint, text, text) from public, anon, authenticated;

-- This RPC reveals a member's email from a phone number and is not used by
-- the current frontend. Keep it unavailable to public client roles.
revoke all on function public.rihula_get_auth_email_by_phone(text) from public, anon, authenticated;

-- Keep private/member and admin RPCs behind a signed-in session.
revoke all on function public.get_finance_leaderboard() from public, anon;
grant execute on function public.get_finance_leaderboard() to authenticated;
revoke all on function public.get_group_finance() from public, anon;
grant execute on function public.get_group_finance() to authenticated;
revoke all on function public.get_member_collection_periods(text) from public, anon;
grant execute on function public.get_member_collection_periods(text) to authenticated;
revoke all on function public.get_member_rank(text) from public, anon;
grant execute on function public.get_member_rank(text) to authenticated;
revoke all on function public.is_rihula_admin() from public, anon;
grant execute on function public.is_rihula_admin() to authenticated;
revoke all on function public.log_admin_activity(text) from public, anon;
grant execute on function public.log_admin_activity(text) to authenticated;
revoke all on function public.rihula_get_admin() from public, anon;
grant execute on function public.rihula_get_admin() to authenticated;

-- Trigger-only / unused privileged functions are not client RPC endpoints.
revoke all on function public.handle_new_auth_user() from public, anon, authenticated;
revoke all on function public.set_activity_admin_identity() from public, anon, authenticated;
revoke all on function public.rihula_audit_admin_mutation() from public, anon, authenticated;
revoke all on function public.handle_new_rihula_member() from public, anon, authenticated;
revoke all on function public.rihula_audit_admin() from public, anon, authenticated;

-- 4) Pin search_path for the helper functions flagged by Supabase.
--    Fully qualify the one helper dependency so an empty path is safe.
create or replace function public.set_member_normalized_phone()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  new.phone_normalized := public.normalize_rihula_phone(new.phone);
  return new;
end;
$function$;

alter function public.normalize_rihula_phone(text) set search_path = '';

create or replace function public.rihula_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$function$;

create or replace function public.set_members_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$function$;

commit;

-- After applying: test a new registration, existing-member activation with a
-- correct old password, activation with an incorrect password, and member
-- login. Also enable Supabase Auth leaked-password protection in the Auth
-- dashboard settings; that control is not configurable by this SQL migration.
