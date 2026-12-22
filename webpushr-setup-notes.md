# RIHULA Webpushr integration

## What changed
- Added `webpushr-site.js` and loaded it on the site's standalone HTML pages.
- Reused the existing root `sw.js` PWA worker. It imports `https://cdn.webpushr.com/sw-server.min.js` and Webpushr setup uses `sw: "none"` to prevent a competing root-scope worker.
- Removed active OneSignal SDK/adapter references from the member dashboard and dedicated profile pages. The old `rihula-onesignal.js` remains in the repository as a legacy backup and is no longer loaded.
- Updated `admin-finance.js` so the existing admin notification form sends phone pushes through the new authenticated Webpushr function (three-member batches), while preserving the in-app `notifications` rows.
- Added `rihula-push-test.html`, a small signed-in member test page.
- Added `rihula-webpushr.js`, which links the authenticated, approved member to the Webpushr custom attribute `RihulaAuthId`. On sign-out it changes the attribute to `signed-out` so a shared browser is not left assigned to the previous member.
- Added two Supabase Edge Functions:
  - `webpushr-test-self`: an approved member can send a test notification only to their own authenticated ID.
  - `webpushr-send-to-member`: an active RIHULA admin can send a notification to one approved member by Auth ID. The function validates both admin and target member server-side.
  - `webpushr-notify-admins`: an active RIHULA admin can alert all active admins by their `RihulaAuthId`; each recipient is checked server-side.

## Important Webpushr dashboard setup
1. Keep the site URL as `https://michael645358.github.io/RIHULA-MUKHOBOLA/`.
2. Configure the Webpushr prompt to appear on the RIHULA site so visitors can subscribe. The SDK is loaded site-wide.
3. Use the existing RIHULA `sw.js` only. Do not upload/register a second `webpushr-sw.js` worker because this integration uses the shared worker method.
4. In Webpushr Logs, verify that subscribers receive the `RihulaAuthId` custom attribute after an approved member signs in.

## Supabase secrets required
The project already has these configured by the user:
- `WEBPUSHR_API_KEY`
- `WEBPUSHR_AUTH_TOKEN`

The Edge Functions also use Supabase's injected `SUPABASE_URL`, publishable/anon key, and secret/service-role key environment variables. No Webpushr REST credential is included in browser code.

## Deploy
Deploy these folders as Supabase Edge Functions:
- `supabase/functions/webpushr-test-self/`
- `supabase/functions/webpushr-send-to-member/`
- `supabase/functions/webpushr-notify-admins/`

Keep JWT verification enabled for both functions. They independently validate the bearer token and permissions as an additional check.

## Test sequence
1. Publish the website files to GitHub Pages.
2. Open RIHULA in Chrome on Android and sign in as an approved member.
3. Accept Webpushr's subscription prompt.
4. In Webpushr dashboard Logs, confirm the `RihulaAuthId` attribute equals that member's Supabase Auth user ID.
5. Open `https://michael645358.github.io/RIHULA-MUKHOBOLA/rihula-push-test.html` while signed in and tap **Send test notification to my phone**; the test push should arrive only on the current member's subscribed browser(s).
6. Test `webpushr-send-to-member` using an admin session and a known approved member Auth ID.

## Notes / safety
- Custom attributes are browser-specific in Webpushr. If a member subscribes on two browsers/devices, each browser must sign in to RIHULA so each subscription receives the same `RihulaAuthId` attribute.
- Webpushr's custom-attribute API sends to every subscriber matching that attribute. The function uses exactly one attribute pair to avoid broad OR matching.
- The admin Finance Centre notification form is wired to Webpushr. Automatic push triggers for approval, contribution, M-PESA, withdrawal, and savings events have not been added yet; wire those only after the self-test and one-member delivery test pass.
- OneSignal secrets and backup files are intentionally retained during migration. Remove them only after successful production verification.

## Contribution notification update — 22 Dec 2026
- Manual admin-recorded contributions now attempt a targeted Webpushr push to each member only after the `contributions` insert succeeds.
- The same save flow calls `webpushr-notify-admins` to alert active administrators after a successful insert.
- Admin dashboard pages now load the identity bridge, allowing an admin who has subscribed to Webpushr to register their own `RihulaAuthId`.
- A failed push does not reverse, repeat, or misreport a contribution that has already been saved.
