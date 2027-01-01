# RIHULA Phase 5 — Security and Financial Integrity Audit

**Audit type:** Static source/configuration review of the supplied Phase 4 project archive.  
**Date:** 2027-01-01  
**Scope:** Browser JavaScript/HTML, checked-in SQL scripts, Supabase bootstrap, admin authorization flow, finance RPC definitions, and Till payment UI notes.

## Executive summary

No live Supabase database, Edge Function environment, Safaricom Daraja account, or deployed website was accessed. This is therefore a source-code audit, not a production penetration test or confirmation of current live database state. No database migrations or live changes were made.

The browser bootstrap contains a Supabase publishable key, not an apparent service-role/secret key. A publishable key is expected to be public; database security must be enforced by RLS and server-side function authorization.

## Findings

### F-01 — Historical RLS-disabled finding requires immediate live verification
**Severity: Critical if still true; status: unverified in this audit.**

`RIHULA_SECURITY_REVIEW_REQUIRED.sql` records a prior inspection (2026-11-30) where RLS was disabled on `members`, `contributions`, `withdrawals`, `messages`, `pending_contributions`, `leadership`, and `settings`. Existing policies do not protect tables while RLS is disabled. This source note is historical and cannot establish the current state.

**Action:** Inspect current `pg_class.relrowsecurity`, `pg_policies`, grants, and exposed schema in the confirmed production project. Enable RLS only after designing and testing matching policies for every legitimate member/admin/public workflow. Do not run a blanket enable script.

### F-02 — Finance leaderboard RPC exposes detailed financial rows to every authenticated caller
**Severity: High.**

`RIHULA-FINANCE-FIX.sql` defines `get_finance_leaderboard()` as `SECURITY DEFINER`, grants it to `authenticated`, and the function returns each member's name, phone, contributions, withdrawals, and net savings. Unlike `get_member_finance()` and `get_member_rank()`, it has no caller authorization check. This exposes identifiable financial data to any authenticated user if this definition is deployed as written.

**Action:** Decide the intended public leaderboard fields. Prefer a privacy-minimised function returning only approved display name/rank and any explicitly approved aggregate, with no phone, withdrawals, or personal totals unless policy permits. Restrict detailed financial reporting to administrators. Verify deployed function definition and grants before applying a replacement.

### F-03 — Group finance RPC has no administrator check
**Severity: Medium to High depending on intended visibility.**

`get_group_finance()` is `SECURITY DEFINER`, granted to `authenticated`, and returns group contribution, withdrawal, and net totals without an explicit admin check. This may be intentional if all members may view group totals; confirm that policy. It should not be treated as an admin-only report in its current form.

**Action:** Confirm intended visibility and enforce it in the function if totals are restricted.

### F-04 — Legacy `admin-1.html` relies on a sessionStorage flag
**Severity: High if the legacy page remains reachable.**

The page's inline gate checks only `sessionStorage.adminVerified === "true"`. This is client-controlled state and is not authentication. The page does not itself invoke `RihulaAdmin.requireAdmin()` in the inspected opening code. No references to `admin-1.html` were found in the supplied HTML/JS, but a direct URL remains possible.

**Action:** Retire/redirect this legacy page or add the same server-backed Supabase Auth + `is_admin` check used by the current admin guard. Never rely on a browser storage flag for authorization.

### F-05 — Till payment browser UI depends on backend RPC guarantees
**Severity: High impact, backend verification required.**

`admin-till-payments.js` calls `assign_rihula_till_payment` and checks for `{ok:true}`. The accompanying setup notes describe unique receipt IDs, admin-only receipt reads, and server-side duplicate protection, but the SQL/function implementation is not included in the inspected source as a definitive current migration. The frontend confirmation dialog is not a security boundary.

**Action:** Verify the deployed function body, `SECURITY DEFINER`/invoker mode, fixed `search_path`, admin authorization, row locking, receipt status transitions, unique constraint on `trans_id`, and exactly-once contribution insertion. Verify callback token validation and secret configuration in Supabase Edge Function settings. Never credit from a browser claim or STK initiation response.

### F-06 — Withdrawal processing has useful safeguards but needs live schema/concurrency tests
**Severity: Medium.**

The checked-in `process_member_withdrawal()` function requires `is_rihula_admin()`, rejects non-positive amounts, checks the member, locks the member row, calculates available balance, and inserts the withdrawal. This is a positive design. However, the source does not establish that this exact function is deployed, that the member lookup is unique, that all contribution/withdrawal rows use identical phone normalization, or that all write paths are forced through this function.

**Action:** Verify constraints and all table write grants/policies. Test two concurrent withdrawals, duplicate/ambiguous phone matches, and direct table writes as member/anon/admin.

### F-07 — Sensitive legacy password column needs database-side review
**Severity: High if populated/exposed; status: unverified.**

The security review SQL explicitly warns that `members.password` is a legacy plaintext-looking column and says not to drop it before the existing-member activation flow is migrated. Frontend grep did not identify a direct select of that column in the inspected files, but source review cannot establish whether the column contains plaintext, whether it is exposed through API grants, or whether older RPCs use it.

**Action:** Inspect column contents without exporting passwords, API privileges, views/functions, and activation RPC logic. Migrate users to Supabase Auth, remove legacy password material safely after migration, and never use this column as an authorization credential.

### F-08 — Security-definer function inventory is incomplete without live catalog access
**Severity: Medium.**

Several checked-in SQL files define `SECURITY DEFINER` functions. Some set `search_path = public` and revoke `PUBLIC` execution; the audit cannot establish whether all deployed functions have equivalent controls or whether overloads/older definitions remain.

**Action:** Inventory every function in the live exposed schemas, inspect owner, `prosecdef`, `proconfig`, and execute grants. Require `auth.uid()`/role checks where appropriate, fixed search paths, and least-privilege grants.

## Positive observations

- `supabase.js` uses a `sb_publishable_...` key. No obvious service-role key, Daraja consumer secret, private key, or JWT-shaped secret was found in the scanned frontend source files.
- `admin-auth.js` checks the authenticated Supabase user against the `members` row and `is_admin`, rather than trusting a PIN stored in browser code.
- `get_member_finance()` and `get_member_rank()` validate that the requested phone belongs to the authenticated member or an administrator.
- The withdrawal RPC includes an administrator check, positive-amount validation, balance check, and row lock.
- The Till UI calls a backend RPC rather than directly inserting a contribution from the browser.

## Required live verification sequence

1. Confirm the production Supabase project reference from the deployed website and project dashboard; do not assume the checked-in URL is still production.
2. Read-only inspect RLS flags, policies, table grants, exposed schemas, views, and function definitions/grants.
3. Verify `members.password` usage and exposure without displaying or exporting password values.
4. Verify admin role checks and all legacy admin routes.
5. Verify Till C2B callback token, receipt uniqueness, matching ambiguity handling, transaction locking, and exactly-once crediting.
6. Verify STK Push status confirmation and ensure initiation alone never credits a contribution.
7. Test member A, member B, admin, and unauthenticated sessions against each read/write workflow.
8. Only then prepare narrowly scoped migrations with rollback steps and regression tests.

## Changes made in Phase 5

- Added this audit report to the project archive.
- No SQL, JavaScript authorization logic, credentials, Supabase settings, database records, Edge Functions, or payment endpoints were changed.
- No claim is made that production is secure until the live verification sequence is completed.
