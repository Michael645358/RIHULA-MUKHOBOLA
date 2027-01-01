-- RIHULA Phase 7: read-only financial integrity checks.
-- Run only against the verified production project. This file does not mutate data.

-- Unique constraints/indexes protecting M-Pesa identifiers and links.
select tablename, indexname, indexdef
from pg_indexes
where schemaname = 'public'
  and tablename in ('mpesa_transactions','mpesa_contribution_links','rihula_till_payments')
order by tablename, indexname;

-- Aggregate payment and withdrawal integrity counts (no personal data returned).
select jsonb_build_object(
  'stk_total', (select count(*) from public.mpesa_transactions),
  'stk_success_with_receipt', (select count(*) from public.mpesa_transactions where status in ('success','paid') and mpesa_receipt is not null),
  'stk_success_unlinked', (select count(*) from public.mpesa_transactions t where status in ('success','paid') and mpesa_receipt is not null and not exists (select 1 from public.mpesa_contribution_links l where l.transaction_id=t.id)),
  'duplicate_stk_receipts', (select count(*) from (select mpesa_receipt from public.mpesa_transactions where mpesa_receipt is not null group by mpesa_receipt having count(*)>1) d),
  'till_total', (select count(*) from public.rihula_till_payments),
  'duplicate_till_receipts', (select count(*) from (select trans_id from public.rihula_till_payments group by trans_id having count(*)>1) d),
  'withdrawal_requests', (select count(*) from public.withdrawal_requests),
  'approved_requests_missing_ledger', (select count(*) from public.withdrawal_requests r where status='approved' and (withdrawal_id is null or not exists (select 1 from public.withdrawals w where w.id=r.withdrawal_id)))
) as financial_integrity_snapshot;
