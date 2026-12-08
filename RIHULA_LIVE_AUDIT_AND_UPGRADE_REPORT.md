# RIHULA V2.5 — Live Audit and Safe Upgrade Report

Audit date: 8 December 2026

## Upgrade changes in this package

- Updated Supabase JS CDN references from 2.45.4 to 2.103.3 so pages use the same SDK version already used by the Finance Centre and the bootstrap fallback.
- Added keyboard-operable admin dashboard tabs (Left/Right or Up/Down, Home, End), tab focus management, and explicit tab/panel accessibility relationships. The existing six dashboard sections and routes remain intact.
- Added an explicit in-flight guard to the Finance Centre notification submit flow. The existing recipient de-duplication by Supabase Auth user ID remains in place.
- Bumped the service-worker cache name to `rihula-v25-2026-12-08-security-and-admin-tabs` so deployed clients can fetch the updated files.
- No contribution rows, member records, finance data, credentials, SQL functions, or database policies were changed.

## Static validation

- 24 standalone JavaScript files: `node --check` passed.
- 43 HTML pages and 60 inline script blocks: JavaScript syntax checks passed.
- No missing local script, stylesheet, or image references were found.
- One duplicate-ID scanner match in `personal-collections-admin.html` is a JavaScript template placeholder (`${r.id}`), not a repeated literal HTML ID.
- ZIP integrity should be checked after packaging.

## Live Supabase findings

The connected project is `RIHULA-MUKHOBOLA` (`qezbkcixzhdtntflljgy`), status `ACTIVE_HEALTHY`.

### Critical: Row Level Security is disabled

Live Supabase security checks report RLS disabled on seven exposed `public` tables:

- `members`
- `contributions`
- `withdrawals`
- `messages`
- `pending_contributions`
- `leadership`
- `settings`

The existing policies on these tables are not enforced while RLS is disabled. Supabase reports that the tables are exposed to the `anon` and `authenticated` client roles. This can allow unauthorised reading or modification of member and financial data.

**Do not simply enable RLS on all seven tables in one step.** The existing application has public pages, member flows, admin workflows, and RPC functions that need different policies. Enabling RLS without a table-by-table policy plan can lock out legitimate users. This package intentionally does not change production RLS.

### Other live security findings

- `members.password` is a legacy plaintext-looking column. It must not be selected by browser pages or used as an authorization credential. The existing old-member activation SQL compares against this legacy value, so removal requires a planned migration of the activation flow—not a blind column drop.
- Supabase reports `SECURITY DEFINER` functions callable by `anon` or `authenticated`. Some may be intentionally callable RPCs with checks inside their bodies, but each function needs review. In particular, admin mutations and account activation must verify the authenticated caller and target ownership/admin status inside the function.
- Supabase reports mutable `search_path` on four helper functions. Pin their search paths after reviewing their definitions.
- Supabase reports overlapping permissive policies on several finance/member tables and one duplicate index on `activity_logs`.
- Leaked-password protection is disabled in Supabase Auth; enable it in Auth security settings after reviewing the sign-in experience.

### Positive findings

- The browser config contains a Supabase publishable key, not a service-role/secret key.
- Admin login uses Supabase email/password and checks the linked member's `is_admin` value; no hard-coded admin PIN was found in the active login flow.
- The active Edge Functions include `send-rihula-push`, `rehula-mpesa`, and `rehula-mpesa-status`.
- M-PESA transaction records have unique checkout-request and receipt fields. The payment-status endpoint checks that the transaction belongs to the signed-in user.
- The Finance Centre's in-app notification sender deduplicates recipients by Auth user ID and now also has an explicit in-flight submit guard.

## Important notification finding

The current `member-operations.js` reads the signed-in user's own `notifications` rows. The Finance Centre inserts one in-app row per selected Auth user. A broadcast to seven active accounts therefore creates seven recipient rows in total, but each member should see only their own row.

The old root-level `sendNotification` script calls the `smart-function` endpoint and is not referenced by the active HTML pages. The current deployed push Edge Function is `send-rihula-push`. The push function targets a member's OneSignal External ID; OneSignal can deliver to every subscription attached to that External ID. If one physical device has accumulated multiple subscriptions, duplicate push alerts may occur even when the server sends only one API request. The live subscription state was not available in this audit, so that is a likely avenue to investigate—not a confirmed root cause.

## M-PESA validation limits

The deployed M-PESA Edge Functions are active. This audit did not initiate a live STK Push, alter Daraja secrets, replace the payment functions, or create financial records. A real end-to-end test still needs a controlled sandbox payment and verification of success, failure, cancellation, timeout, and duplicate callback handling. Contributions must continue to be recorded only after a verified successful callback.

## Recommended next security sequence

1. Back up the live database and export current policies/functions.
2. Review the actual definitions of all 7 RLS-disabled tables and every client query that accesses them.
3. Define separate policies for public read-only data, authenticated member-owned data, and admin-only operations.
4. Test the policy set in a development branch before applying it to production.
5. Remove browser access to the legacy password column and migrate old-member activation to a safe verification process.
6. Audit each `SECURITY DEFINER` function and revoke default/public execution where it is not needed.
7. Enable leaked-password protection and retest authentication.
8. Test contribution, withdrawal, notifications, profile uploads, chat, and M-PESA with member and administrator accounts.

## Preserved features

The update retains the current RIHULA pages, contribution ledger, group and personal contribution workflows, profile pages, achievements, chat, admin tools, withdrawal requests, Finance Centre, PWA files, and M-PESA frontend integration. No feature pages were removed.
