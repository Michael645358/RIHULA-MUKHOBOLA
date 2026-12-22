# RIHULA Webpushr migration changelog — 22 Dec 2026

## Files added
- `webpushr-site.js` — site-wide Webpushr SDK loader using the supplied site key and `sw: "none"`.
- `rihula-webpushr.js` — Supabase Auth to Webpushr custom-attribute bridge (`RihulaAuthId`), including sign-out clearing and a self-test helper.
- `rihula-push-test.html` — signed-in member test page.
- `supabase/functions/webpushr-test-self/index.ts` — authenticated approved-member self-test Edge Function.
- `supabase/functions/webpushr-send-to-member/index.ts` — authenticated admin-only single-member notification Edge Function.
- `webpushr-setup-notes.md` — setup and deployment instructions.

## Files changed
- `sw.js` — removed OneSignal worker import and imported Webpushr worker code into the existing PWA worker; bumped cache version.
- `member.html` — removed OneSignal SDK and adapter; loaded Webpushr bridge.
- `admin-finance.js` — switched manual admin push notifications from the old OneSignal function to Webpushr, with three-recipient batches and per-member server validation.
- `admin-finance.html` — bumped admin-finance.js cache version.
- `member.js` — updated sign-out diagnostic wording; Webpushr bridge now clears the custom attribute before Supabase sign-out.
- All standalone root HTML pages except the offline fallback now load `webpushr-site.js` site-wide. The nine member/profile pages that previously used OneSignal now load `rihula-webpushr.js`.

## Legacy retained
- `rihula-onesignal.js.legacy-backup` retains the former browser integration for rollback/reference.
- Existing OneSignal Supabase secrets and deployed `send-rihula-push` function have not been deleted or modified.

## Validation
- `node --check` passed for `webpushr-site.js`, `rihula-webpushr.js`, `member.js`, `admin-finance.js`, and `sw.js`.
- TypeScript syntax/type check passed for both new Edge Function source files using Deno/Supabase ambient declarations.
- Active HTML and service-worker files contain no OneSignal SDK or adapter references.
- Both Supabase Edge Functions deployed to project `qezbkcixzhdtntflljgy` with JWT verification enabled (version 2 each).
- Real push delivery has not yet been tested on a subscribed phone; this requires publishing the website files and accepting the Webpushr subscription prompt.

## Contribution alerts — 22 Dec 2026
- Updated `record-contribution.js` to fetch each approved member's `auth_id` and request a targeted member push only after the contribution insert succeeds.
- Added authenticated admin alert function `webpushr-notify-admins` (JWT verification enabled); it verifies the caller is an active admin and targets active admins individually.
- Added the Webpushr identity bridge to admin finance/dashboard pages so subscribed admins can receive targeted alerts.
- Added `supabase/functions/webpushr-notify-admins/index.ts` to the project archive.
