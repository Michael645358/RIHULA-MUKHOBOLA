# RIHULA — Production Security Work (Manual Approval Required)

This is a review checklist, not an executable migration. Do not paste a blanket `ENABLE ROW LEVEL SECURITY` script into production.

## Tables requiring policy design

- `members`: member self-read/update, admin management, public-safe profile fields only.
- `contributions`: member own-history reads, admin inserts/updates/deletes, no public finance access.
- `withdrawals`: member own-history reads, admin-only ledger mutations.
- `messages`: authenticated chat read/send rules and owner/admin delete rules.
- `pending_contributions`: member own request visibility and admin review.
- `leadership`: public read if intended; admin-only writes.
- `settings`: expose only safe public settings; admin-only changes.

## Function review

Review all exposed `SECURITY DEFINER` functions. For each function:

1. Confirm `auth.uid()` is required where appropriate.
2. Confirm the caller owns the target record or passes `public.is_rihula_admin()` for administrative actions.
3. Set a fixed `search_path` (normally `public, pg_temp` or a narrower list).
4. Revoke `EXECUTE` from `PUBLIC` and `anon` unless anonymous invocation is explicitly required and safely validated.
5. Grant execution only to the intended role.
6. Test using a normal member, an administrator, and an unauthenticated client.

## Do not do these things

- Do not expose a Supabase service-role/secret key in browser code.
- Do not drop `members.password` until the existing-member activation flow is migrated and tested.
- Do not enable RLS without the matching policies and an application regression test.
- Do not insert a contribution from the browser merely because an STK Push was initiated; require verified payment confirmation.
