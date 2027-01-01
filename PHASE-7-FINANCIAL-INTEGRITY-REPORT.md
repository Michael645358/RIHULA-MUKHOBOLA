# RIHULA Phase 7 — Financial Integrity and M-Pesa Verification

Date: 2027-01-01
Production project inspected: `qezbkcixzhdtntflljgy` (`RIHULA-MUKHOBOLA`)

## Scope and safety

This phase used read-only inspection of the live database schema, constraints, indexes, selected function definitions, Edge Function source, and aggregate integrity counts. No contribution, withdrawal, member, M-Pesa, Till, or notification records were inserted, updated, or deleted. No payment was replayed and no test payment was initiated.

## Verified safeguards

- `mpesa_transactions.checkout_request_id` has a unique constraint.
- `mpesa_transactions.mpesa_receipt` has a unique constraint.
- `rihula_till_payments.trans_id` has a unique constraint.
- `mpesa_contribution_links` enforces one link per transaction, one link per receipt, and one link per contribution.
- `rihula_confirm_stk_payment` locks the target STK transaction, checks amount and payer phone, rejects failed/cancelled transactions, prevents receipt reuse, and inserts the contribution and link in one database transaction. Its execute privilege is not granted to `anon` or `authenticated`; the deployed Edge Function calls it server-side.
- `process_rihula_till_payment` is not executable by `anon` or `authenticated`; the C2B Edge Function invokes it using the service role after checking its webhook token and expected business shortcode.
- `assign_rihula_till_payment` requires an authenticated RIHULA administrator, locks the payment row, and returns a duplicate result if the payment is already credited.
- `process_member_withdrawal` checks administrator authorization, locks the member row, checks available balance, and inserts a withdrawal ledger row.
- `review_withdrawal_request` requires administrator authorization, locks the request, rejects already-reviewed requests, and calls the withdrawal processor before marking the request approved.

## Live data integrity snapshot

- STK transaction rows: 17.
- Successful/paid rows with receipt: 11.
- Existing STK contribution links: 8.
- Successful/paid rows with receipt but no link: 3 (transaction IDs 37, 40, and 41).
- Duplicate STK receipts: 0.
- Till payment rows: 0; therefore automatic C2B receipt ingestion and member assignment could not be proven with live transaction data.
- Withdrawal requests: 0; therefore the approval workflow could not be exercised against real requests.
- Duplicate Till transaction IDs: 0.

The three unlinked successful STK rows have possible matching contribution candidates by amount, phone and a +/-10-minute timestamp window, but the candidate counts are ambiguous (1, 2 and 2 respectively). These are **not safe to auto-repair** using approximate matching. Reconcile each against the official Safaricom statement and the existing contribution ledger before any backfill. Do not re-run callbacks or insert replacement contributions based on this report.

## Findings / limitations

1. Historical STK rows 37, 40 and 41 are marked successful with M-Pesa receipts but lack rows in `mpesa_contribution_links`. This may reflect an earlier implementation path or an incomplete historical ledger link. The current confirmation function has safeguards, but the legacy rows need manual reconciliation.
2. The Till table is empty. C2B automation is configured in the deployed Edge Function source, but no production Till payment record was available to prove the full callback-to-member-credit flow.
3. There are no withdrawal requests or withdrawal ledger rows in the inspected database snapshot, so withdrawal behavior is supported by source-level checks only, not live transaction testing.
4. A source-level check is not a Safaricom sandbox/production payment test. Do not treat this report as confirmation of a live end-to-end payment.

## Recommended next actions

- Reconcile transaction IDs 37, 40 and 41 against Safaricom statements and contribution history; preserve any existing contribution and only backfill a missing link after exact evidence is established.
- Run one controlled low-value STK test and one controlled Till C2B test with the treasurer's approval, then verify one and only one contribution is created for each receipt.
- Run a controlled withdrawal request/approval test using a test member or a formally approved small amount, confirming balance-before and balance-after.
- Review Supabase Security Advisor warnings about callable `SECURITY DEFINER` functions individually. Do not blanket-revoke functions because some are required by the existing frontend; retain explicit ownership/admin checks and limit execute grants where safe.

## Changes made in Phase 7

No live schema or data changes were made. No application payment code was changed. This is intentional: the three historical unlinked transactions cannot be safely resolved from approximate matches, and there are no live Till or withdrawal records with which to validate behavior.
