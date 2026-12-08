# RIHULA Features V1 — implementation guide

This package extends the uploaded RIHULA project without replacing the existing member/admin pages, Supabase client, finance engine, contribution history, or Daraja integration.

## Added

- `admin-finance.html`, `admin-finance.css`, `admin-finance.js`: admin Finance Centre with period reporting, CSV export, withdrawal request approvals, in-app notification broadcast/targeting, and recent finance audit events.
- `member-operations.js` plus a new member dashboard panel: members can submit withdrawal requests, view their status, and read/mark notifications.
- `RIHULA_FEATURES_V1_MIGRATION.sql`: creates the withdrawal request workflow, in-app notifications, append-only activity-log permissions, finance audit triggers, and admin reporting RPC.
- `RIHULA_SECURITY_REVIEW_REQUIRED.sql`: documents the live RLS issue and a controlled enablement checklist. It intentionally does not turn RLS on automatically.

## Apply order

1. Back up the Supabase project and export the current schema/policies.
2. Review `RIHULA_SECURITY_REVIEW_REQUIRED.sql`. The live project inspection found RLS disabled on `members`, `contributions`, `withdrawals`, `messages`, `pending_contributions`, `leadership`, and `settings`. Policies exist on several tables but are not enforced while RLS is disabled. Do not enable all seven until each existing page, RPC and public read flow has been tested.
3. Apply `RIHULA_FEATURES_V1_MIGRATION.sql` in Supabase SQL Editor after confirming the existing `is_rihula_admin()` and `process_member_withdrawal(text,numeric,text)` functions are installed and correct.
4. Upload the updated project files to the same static host. The Finance Centre is linked from the admin navigation and admin tools.
5. Test with one ordinary member account and one admin account before opening it to all members.

## M-PESA status

The connected Supabase project already has active `rehula-mpesa` (v9) and `rehula-mpesa-status` (v2) Edge Functions and an `mpesa_transactions` table. The member page already calls the payment function and waits for the status endpoint/callback before displaying a confirmed receipt. This package deliberately does not overwrite the live Daraja function or its credentials. Verify STK push, Safaricom callback, duplicate callback handling, cancellation and receipt matching in Daraja sandbox before production use. Never mark a contribution as paid from the browser's STK response alone.

## Security limitations requiring review

- Live inspection found the `members.password` column. Confirm it contains no reusable plaintext passwords, remove/retire it only after auditing the legacy custom-auth migration and recovery flow, and never select it in the browser.
- `activity_logs` had an administrator DELETE policy. The migration removes that policy and revokes direct client write/delete access so the audit trail is append-only for authenticated clients.
- Existing `rehula-mpesa` has `verify_jwt=false` because the same endpoint must accept Safaricom callbacks. Its initiation branch must continue to validate the member's Supabase access token itself; do not change this setting without separating the callback endpoint from authenticated initiation.
- The M-PESA Edge Function, Daraja secrets, and live database were not modified by this ZIP build. The SQL migration is provided for controlled application and verification.

## Verification checklist

- Member can create a request only for their own authenticated account and within available group savings.
- Request remains pending and does not change savings until approval.
- Two administrators cannot approve the same request twice; the database function locks the request and calls the existing atomic withdrawal processor.
- Rejected requests do not create withdrawal ledger entries.
- Members can read only their own notifications and update only `read_at`.
- Admin report RPC rejects non-admin sessions and limits report windows to 367 days.
- CSV export matches the displayed report totals.
- Audit events are readable by admins and cannot be deleted by authenticated client roles.
- M-PESA tests cover success, failed, cancelled, delayed and duplicate callback scenarios.
