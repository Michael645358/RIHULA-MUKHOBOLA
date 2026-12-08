# RIHULA implementation status — 30 November 2026

## Implemented in this project package
- Admin Finance Centre page, styles and script.
- Member withdrawal request form and request status list.
- Member in-app notifications list and read-state control.
- Admin targeted/all-member in-app notification sender.
- Admin financial period summary and CSV export.
- Admin withdrawal request approval/rejection UI.
- Append-only audit-log client UI and migration changes.
- Database migration SQL and a separate security review checklist.

## Verified locally
- All top-level JavaScript files pass `node --check`.
- Admin, member and new Finance Centre HTML parse successfully.
- No duplicate IDs in those pages.
- All local script and stylesheet references in those pages resolve.
- Existing files remain in the ZIP; changes are additive except for the audit-log delete control being replaced with an append-only notice.

## Not deployed to the live database
The connected production Supabase project has RLS disabled on seven existing public tables. Enabling it without a table-by-table policy review can lock out legitimate application flows. Therefore the new SQL is included for controlled application, but was not automatically run against production. The SQL migration also expects the existing `public.is_rihula_admin()` and `public.process_member_withdrawal(text,numeric,text)` functions.

## M-PESA
The live Supabase project already has active `rehula-mpesa` v9 and `rehula-mpesa-status` v2 Edge Functions. They were not replaced or redeployed. Daraja credentials and live callback behavior were not altered. Complete sandbox testing is still required for successful, failed, cancelled, delayed and duplicate callback events.
