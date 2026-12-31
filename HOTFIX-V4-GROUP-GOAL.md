# RIHULA Member Portal V4 Hotfix — Group Goal

## Change
- `finance.js` now uses Supabase `.maybeSingle()` for the optional `settings.id = 1` row.
- If no row exists, the UI uses the same KSh 30,000 default documented in the group-goal SQL migration.
- Other errors are still surfaced to the console; no error is silently treated as a successful query.

## Scope and safety
- Frontend-only patch.
- No SQL, production data, RLS policies, Supabase settings, or live deployment changed.
- This addresses the observed `PGRST116` group-goal settings lookup. It does not by itself prove the entire blank dashboard is fixed; the page must be retested in a browser.
