# RIHULA Automatic Till Payments — Deployment Notes

## What this update adds
- `admin-till-payments.html`: administrator page for incoming direct Till receipts.
- `admin-till-payments.js`: reads the C2B receipt ledger, filters statuses, and assigns unmatched receipts through the protected `assign_rihula_till_payment` RPC.
- `admin-till-payments.css`: responsive layout.
- `admin.html`: adds the Till Payments link in the admin navigation and quick-launch area.

## Existing backend found in the Supabase project referenced by this ZIP
The project already has:
- Active `rihula-collections` Edge Function (version 4), separate from the existing `rehula-mpesa` STK Push function.
- `public.rihula_till_payments` with a unique `trans_id` receipt key and statuses `unmatched`, `review`, and `credited`.
- `public.process_rihula_till_payment(...)`, which automatically matches a unique active member by normalized payer phone, records a contribution only once, and creates an in-app payment notification.
- `public.assign_rihula_till_payment(...)`, which allows an authenticated RIHULA administrator to assign an unmatched/review payment and create the contribution once.
- Admin-only SELECT policy on the Till receipt table; the browser cannot insert or credit Till receipts directly.

No SQL migration or replacement of the STK Push function is required for this UI update.

## Required Supabase Edge Function secrets
Check that these secret NAMES are configured in the correct Supabase project. Do not put secret values in frontend files or GitHub:
- `MPESA_CONSUMER_KEY`
- `MPESA_CONSUMER_SECRET`
- `MPESA_TILL_NUMBER` (must be the registered Buy Goods Till)
- `MPESA_C2B_WEBHOOK_TOKEN` (long random value used to protect callback URLs)
- `MPESA_ENVIRONMENT` (`sandbox` or `production`; the existing function defaults to production for any value other than `sandbox`)
- Supabase runtime values used by the function: `SUPABASE_URL`, `SUPABASE_ANON_KEY` or `SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.

## Activate Safaricom C2B callbacks
1. Confirm the Till is enabled for Daraja C2B and the credentials belong to that Till.
2. Confirm the secret names above are present and `MPESA_ENVIRONMENT` is correct.
3. Deploy the existing `rihula-collections` function if it is not active in the app's actual Supabase project.
4. Sign in to RIHULA as an administrator and open **Automatic Till Payments**.
5. Select **Register Till callbacks** and confirm the exact Till number. This is a live Safaricom callback-registration action; do not run it against production until credentials and environment have been checked.
6. Make a small controlled payment and verify the receipt appears. Check the member's contribution history, savings, and notification.

## Important matching rules
- Exactly one active member matches the payer phone: credit automatically.
- No matching member: retain as `unmatched`; admin assigns the receipt from the new page.
- More than one matching member: retain as `review`; admin resolves it.
- Repeated Safaricom receipt ID: do not create a second contribution.
- A payment is never credited from a browser-side claim or from the STK Push initiation response.

## STK Push remains separate
The existing `rehula-mpesa` and `rehula-mpesa-status` functions are not changed by this update. Continue using STK Push as before.

## Project consistency check
The uploaded ZIP's `supabase.js` points to project ref `qezbkcixzhdtntflljgy`. Ensure the deployed website and the active Edge Functions/database are using that same project. If the live website has since moved to a different Supabase project, deploy/configure the backend in that project before relying on this page.
