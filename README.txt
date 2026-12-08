RIHULA Contribution Days Update

1. Replace the existing member.js in your SPCK project with this member.js.
2. Open Supabase Dashboard > SQL Editor.
3. Open RIHULA-CONTRIBUTION-DAYS-UPDATE.sql, copy the complete contents, and run it.
4. Reload the Member Dashboard.

New collection buckets:
- Thursday, Friday, Saturday contributions count under Saturday.
- Sunday, Monday, Tuesday, Wednesday contributions count under Wednesday.

The member.js refreshes the group totals after contribution changes when Supabase Realtime is available, and also refreshes on focus/visibility and every 30 seconds as a fallback.
