-- Already applied to Supabase project qezbkcixzhdtntflljgy.
-- Re-running is safe and idempotent.
REVOKE TRUNCATE ON TABLE
  public.members,
  public.contributions,
  public.messages,
  public.pending_contributions,
  public.withdrawals
FROM authenticated;

-- Read-only verification:
SELECT t AS table_name,
       has_table_privilege('authenticated', 'public.' || t, 'TRUNCATE') AS authenticated_can_truncate
FROM unnest(ARRAY[
  'members', 'contributions', 'messages', 'pending_contributions', 'withdrawals'
]) AS t
ORDER BY t;
