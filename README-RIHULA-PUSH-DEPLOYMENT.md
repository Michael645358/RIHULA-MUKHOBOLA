# RIHULA OneSignal push-notification patch

This patch connects existing RIHULA member accounts to the existing OneSignal app and adds phone push to the Finance Centre notification workflow.

## Files to copy
Extract this ZIP into the root of the `RIHULA-MUKHOBOLA` GitHub repository, preserving folder paths and replacing matching files. It includes `sw.js`, `rihula-onesignal.js`, `admin-finance.js`, `admin-finance.html`, `member.js`, `custom-auth.js`, `member.html`, eight profile pages, PWA icons, and the Edge Function source at `supabase/functions/send-rihula-push/index.ts`.

## What this changes
- Initializes OneSignal Web SDK v16 on member/profile pages.
- Combines OneSignal's service-worker runtime with RIHULA's existing offline worker.
- Uses the correct GitHub Pages subfolder scope `/RIHULA-MUKHOBOLA/`.
- Links a signed-in member to OneSignal with their Supabase Auth user ID.
- Requests permission only after the member taps Enable notifications.
- Keeps the in-app notification insert, then requests one bulk phone push for selected active members.
- Retains server-side bearer-token and admin-role validation in the Edge Function.
- Adds the PNG icon files already referenced by the web app manifest.

## Supabase secret
The Edge Function requires `ONESIGNAL_REST_API_KEY` in Supabase Dashboard → Edge Functions → Secrets. Do not place this secret in browser code or send it in chat. Supabase provides its own URL and server-side secret environment. The OneSignal App ID is already in the patch: `9785cd9a-e4e0-432b-b63c-8115c8a3b833`.

## Deploy
1. Open the GitHub repository that publishes `https://michael645358.github.io/RIHULA-MUKHOBOLA/`.
2. Extract this ZIP into the repository root, replacing the included files.
3. Commit and push to the branch used by GitHub Pages.
4. Wait for the Pages deployment to finish.

## Test on Android
1. Open the RIHULA URL in Google Chrome on the Samsung phone (not an in-app browser).
2. Sign in as a member and tap Enable notifications.
3. Allow browser permission and keep the page open briefly for subscription registration.
4. From Admin Finance Centre, send a test notification to that member.
5. Confirm the alert appears in the phone notification shade. Test with another member/device before announcing it to all members.

## Important
In-app notification rows are saved independently and remain saved if phone push fails. A successful OneSignal API response means the push request was accepted, not proof that every phone displayed it. Each member must opt in on every device/browser where they want alerts. Contribution, withdrawal, M-PESA, chat, profile, and authentication workflows are not replaced.
