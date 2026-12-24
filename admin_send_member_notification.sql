-- RIHULA admin notification fan-out. Run once in Supabase SQL Editor.
-- SECURITY INVOKER keeps table RLS in force; only authorized admins may execute.
create or replace function public.admin_send_member_notification(
  p_title text, p_message text, p_recipient_auth_id uuid default null
) returns integer language plpgsql security invoker set search_path = '' as $$
declare v_count integer; begin
  if auth.uid() is null or not public.is_rihula_admin() then raise exception 'Only authorized RIHULA administrators can send announcements'; end if;
  if nullif(btrim(p_title),'') is null or length(btrim(p_title)) > 120 then raise exception 'Title is required and must be 120 characters or fewer'; end if;
  if nullif(btrim(p_message),'') is null or length(btrim(p_message)) > 2000 then raise exception 'Message is required and must be 2000 characters or fewer'; end if;
  if p_recipient_auth_id is not null then
    insert into public.notifications(recipient_auth_id,title,message,category,created_by)
    select m.auth_id,btrim(p_title),btrim(p_message),'announcement',auth.uid() from public.members m
    where m.auth_id=p_recipient_auth_id and m.is_member is true and lower(coalesce(m.status,'')) in ('approved','active')
      and coalesce(m.is_admin,false) is false and lower(coalesce(m.role,'')) not in ('admin','administrator','chairperson','secretary','treasurer');
    get diagnostics v_count = row_count; if v_count=0 then raise exception 'The selected account is not an active RIHULA member'; end if;
  else
    insert into public.notifications(recipient_auth_id,title,message,category,created_by)
    select m.auth_id,btrim(p_title),btrim(p_message),'announcement',auth.uid() from public.members m
    where m.auth_id is not null and m.is_member is true and lower(coalesce(m.status,'')) in ('approved','active')
      and coalesce(m.is_admin,false) is false and lower(coalesce(m.role,'')) not in ('admin','administrator','chairperson','secretary','treasurer');
    get diagnostics v_count = row_count;
  end if; return v_count; end; $$;
revoke execute on function public.admin_send_member_notification(text,text,uuid) from public, anon;
grant execute on function public.admin_send_member_notification(text,text,uuid) to authenticated;
