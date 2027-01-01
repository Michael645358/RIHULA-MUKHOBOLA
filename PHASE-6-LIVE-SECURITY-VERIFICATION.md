# RIHULA Phase 6 — Live Supabase Security Verification

**Date:** 2027-01-01  
**Project:** `RIHULA-MUKHOBOLA`  
**Project ref:** `qezbkcixzhdtntflljgy`  
**Project status:** `ACTIVE_HEALTHY`  
**Scope:** Read-only catalog, RLS, policy, privilege, function, Supabase security-linter, and Edge Function source inspection, plus one narrowly scoped privilege-hardening migration.

## 1. Project identity

The Supabase project reference matches the URL configured in the supplied RIHULA `supabase.js` file and the previously supplied project URL. This is strong confirmation that the inspected project is the RIHULA project. The project is active and healthy.

## 2. RLS status

RLS is enabled on all 15 inspected application tables in the `public` schema:

- `activity_logs`
- `contributions`
- `gallery_images`
- `leadership`
- `members`
- `messages`
- `mpesa_contribution_links`
- `mpesa_transactions`
- `notifications`
- `pending_contributions`
- `personal_contributions`
- `rihula_till_payments`
- `settings`
- `withdrawal_requests`
- `withdrawals`

Correction to the historical Phase 5 note: the historical RLS-disabled state is **not** the current live state for these inspected tables. All were enabled at the time of this Phase 6 check.

`mpesa_contribution_links` has RLS enabled but no policy and no effective table privileges for `anon` or `authenticated`. It is therefore inaccessible to those API roles in the inspected privilege state. Confirm whether this is intentional; do not add a policy without checking its consumers.

## 3. Critical privilege issue found and fixed

Before remediation, `authenticated` had effective `TRUNCATE` privilege on:

- `members`
- `contributions`
- `messages`
- `pending_contributions`
- `withdrawals`

`TRUNCATE` is not constrained by row-level security. This meant an authenticated database role had a table-wide destructive capability that ordinary RLS policies do not contain.

### Applied change

A migration named `revoke_authenticated_truncate_rihula_core_tables` successfully revoked only `TRUNCATE` from `authenticated` on those five tables. No rows, columns, policies, or application functions were changed.

### Post-change verification

A follow-up privilege check returned `false` for `has_table_privilege('authenticated', ..., 'TRUNCATE')` on all five tables. The change is confirmed applied.

The existing `SELECT`, `INSERT`, `UPDATE`, and `DELETE` grants were not changed. Those operations remain subject to the relevant RLS policies. They require separate workflow testing before any further privilege reduction.

## 4. Finance RPC findings

### `get_finance_leaderboard()`

The current live function **does** check `auth.uid()` and `is_rihula_admin()` before returning member names, phone numbers, contribution totals, withdrawal totals, and net savings. This corrects the Phase 5 source-level concern: the current deployed definition has an administrator check. Its `authenticated` execute grant is therefore not by itself proof of exposure, but the function should still be tested with member and admin sessions.

### `get_group_finance()`

This `SECURITY DEFINER` function returns only group-wide contribution, withdrawal, net savings, and balance totals. It has no explicit caller-role check and is executable by authenticated users. Decide whether those group aggregates are intentionally visible to every signed-in member. If not, add a server-side admin check after testing the pages that consume it.

### `get_public_finance_leaderboard()`

This function is executable by `anon` and returns member display names, net savings, and rank. It does not return phone numbers or withdrawal totals, but it does disclose per-member net savings publicly. Confirm that this is an explicit association policy and member-consent decision. If not, replace it with a privacy-minimised public ranking (for example, rank only or approved display names without monetary totals).

### `get_public_association_stats()`

This anonymous `SECURITY DEFINER` function returns total active members, online members, and total contributions. The security linter flags anonymous execution because it is a privileged function; public execution may be intentional for the landing page. Confirm that aggregate totals are approved for public display.

## 5. Legacy password column

The `public.members.password` column still exists. The authenticated role has column-level `SELECT` privilege on it, although RLS limits which member rows can be selected. The `activate_old_member` function is executable only by `service_role`; its inspected body checks the legacy password during activation and sets the column to `NULL` after successful activation.

Do not drop the column or revoke column access blindly: first identify any remaining activation workflow dependencies and verify that all existing members have migrated. Avoid selecting or exporting password values during this work.

## 6. Edge Function checks

The live function inventory includes:

- `rihula-phone-login` — `verify_jwt=false`; its body performs a password sign-in through Supabase Auth and checks the returned user ID against the member record. Add/verify rate limiting and abuse monitoring for this public login endpoint.
- `rehula-mpesa` — `verify_jwt=false` to support the Safaricom callback, while the STK initiation path manually validates the bearer token and member identity. The callback path uses service-role access and the `rihula_confirm_stk_payment` RPC. Continue to verify callback authenticity, amount/phone/receipt matching, and exactly-once recording.
- `rehula-mpesa-status` — `verify_jwt=true` and also validates the bearer token, then restricts lookup by the signed-in member's `member_auth_id`.
- `rihula-collections` — `verify_jwt=false` to support callbacks; the callback path checks `MPESA_C2B_WEBHOOK_TOKEN`, and its admin setup path manually validates the signed-in user and admin role.

No Edge Function secrets or transaction/customer records were read or exported during this audit.

## 7. Supabase security-linter results

The security linter reported:

- Two anonymous-executable `SECURITY DEFINER` functions: `get_public_association_stats()` and `get_public_finance_leaderboard()`.
- Eighteen authenticated-executable `SECURITY DEFINER` functions. Some enforce authorization inside their function body; the linter does not prove a vulnerability merely from the execute grant.
- Leaked-password protection is disabled in Supabase Auth.
- `mpesa_contribution_links` has RLS enabled but no policy.

Enable leaked-password protection in Supabase Auth after considering the effect on password registration/change flows. This setting was not changed in Phase 6.

## 8. Remaining actions before declaring production secure

1. Test member A, member B, admin, and unauthenticated sessions against every table and RPC used by the app.
2. Confirm public visibility policy for individual net-savings leaderboard values and group finance aggregates.
3. Add or verify rate limiting and abuse monitoring for `rihula-phone-login` and other public endpoints.
4. Test M-Pesa callbacks with valid, invalid, duplicate, mismatched amount, mismatched phone, and unknown receipt cases in a safe test environment.
5. Verify all historical member activation records are migrated before planning retirement of `members.password`.
6. Enable leaked-password protection after regression testing the existing login and password-reset flows.
7. Review broad `INSERT`/`UPDATE`/`DELETE` grants against RLS policies and actual frontend usage; do not remove them until workflows are mapped.

## 9. Change log and safety boundary

- One live migration applied: revoke `TRUNCATE` from `authenticated` on five application tables.
- Verified the effective privilege is now false on all five tables.
- No member, contribution, withdrawal, message, or M-Pesa data was changed.
- No RLS policies, authentication settings, Edge Functions, secrets, payment configuration, or frontend code were changed.
- No live member-session regression test or real Safaricom payment test was performed. This report is not a claim that production is fully secure.
