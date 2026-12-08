# RIHULA Personal Contribution Ledger

This update adds a **separate** `personal_contributions` ledger. It does not insert into or modify `public.contributions`, so member-entered personal collections do not alter group contribution totals.

## Install the database table

1. Open the RIHULA Supabase project: `qezbkcixzhdtntflljgy`.
2. Open **SQL Editor**.
3. Open `PERSONAL-COLLECTIONS-SETUP.sql` from this ZIP, copy the entire script, and run it once.
4. The script creates the personal ledger, explicit Data API grants, RLS policies, and indexes. It uses the existing `public.is_rihula_admin()` function already present in the project.

## Member workflow

1. Open the Member Dashboard and find **My Personal Contribution Collection**.
2. Tap **Record**, enter an amount (minimum KSh 50), date, payment method and optional reference.
3. Submit. The entry is marked **pending** and excluded from confirmed personal totals.
4. Only after checking the actual receipt/payment proof should an admin verify it.

The Wednesday bucket covers Sunday–Wednesday. The Saturday bucket covers Thursday–Saturday. Dates use the Africa/Nairobi calendar.

## Admin verification

1. Sign in with an authorized RIHULA admin account.
2. Open Admin Dashboard → **Personal Collections**.
3. Review the member phone, amount, date, payment method and reference.
4. Verify only after checking the actual payment proof, or reject an incorrect entry.

Verified entries appear in the member's personal total and transaction history. This is a separate manual personal ledger; it is not an STK Push payment integration and it does not itself verify M-Pesa transactions with Safaricom.

## Important

- This feature requires a real Supabase Auth session. A stale/local-only `loggedUser` value is not sufficient.
- Members can view only rows owned by their authenticated account. Members cannot update or delete entries. Admins can review and verify/reject entries.
- The SQL must be run in Supabase before the new interface can save records.
- No existing group contribution, withdrawal, or M-Pesa transaction rows are migrated or changed.
