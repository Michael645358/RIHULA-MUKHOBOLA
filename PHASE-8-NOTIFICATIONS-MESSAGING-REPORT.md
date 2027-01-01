# RIHULA Phase 8 — Notifications and Messaging Reliability

Date: 1 January 2027

## Scope and baseline
This phase uses the Phase 7 project archive as its baseline. Existing Supabase authentication, finance, contribution, M-Pesa, messaging, and notification data paths were preserved.

## Findings
1. The active browser push integration in this project is Webpushr (`webpushr-site.js`, `rihula-webpushr.js`, and `sw.js`). The project contains OneSignal legacy/backup files, but active page references found in the audit use Webpushr. No active Firebase SDK or Firebase messaging worker was found in the inspected project files.
2. `index.html` registered `sw.js` inline while `webpushr-site.js` also registered the same worker. This was redundant registration ownership.
3. The Webpushr loader did not have a page-level initialization guard, so including it more than once could queue duplicate SDK setup and registration work.
4. The member notification centre uses recipient-scoped Supabase queries and recipient-scoped updates for read/delete actions.
5. The admin finance notification flow deduplicates recipients by Auth user ID and prevents concurrent submits in the same page. In-app notification rows are saved before best-effort push delivery; push failure does not reverse the saved in-app rows.
6. Community chat sends through the authenticated `community-chat-send` Edge Function. The project archive does not contain the deployed Edge Function source directory, so its current live push implementation cannot be fully audited or safely modified from this archive alone.

## Changes made
- Added a page-level guard to `webpushr-site.js` to prevent repeated loader initialization.
- Centralized service-worker registration in `webpushr-site.js`; removed the duplicate inline registration from `index.html`.
- Added a shared registration promise so a repeated call in the same page reuses the registration operation.
- Updated all HTML references to the site-wide loader with a Phase 8 cache-busting version.
- Bumped the service-worker cache name to `rihula-v31-2027-01-01-phase8-notifications` so clients can transition to the updated worker cache.

## Preserved
- Webpushr remains the active provider; no provider migration was attempted.
- OneSignal legacy/backup files were retained.
- Existing in-app notification database logic and notification management actions were not changed.
- No Supabase schema, RLS, financial records, M-Pesa records, secrets, or Edge Functions were changed.

## Validation
- JavaScript syntax checks passed for the changed JavaScript files.
- Confirmed the duplicate inline service-worker registration block is removed from `index.html`.
- Confirmed HTML loader references use the new cache-busting version.
- ZIP integrity checked after packaging.

## Not verified
- No real-device push test was performed; provider acceptance is not proof of device delivery.
- Firebase is not active in the inspected project. A Firebase migration requires the user's explicit provider decision and a complete Firebase project configuration.
- The deployed `community-chat-send` and Webpushr Edge Functions are not present in this project archive, so their deployed versions and push behavior were not re-verified in this phase.
- No live Supabase or provider configuration was changed.

## Recommended next check
Publish the ZIP, then test one signed-in approved member's Webpushr subscription and one self-test push on the Samsung Android device. Confirm a single arrival in the phone notification tray before enabling broader automatic push triggers.
