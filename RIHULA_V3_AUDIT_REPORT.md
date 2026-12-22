# RIHULA V3 audit and cleanup report

Date: 22 December 2026
Source package: `rihula (5).zip`

## Release decisions

- Keep the current static GitHub Pages root layout. Do not move runtime HTML/CSS/JS into folders because pages currently use relative paths.
- Keep `admin.html` as the official dashboard; it loads `admin-dashboard-3.css`.
- Retire the unused alternate dashboard files and clearly unreferenced legacy styles from the deployable package. They are preserved in `RIHULA_V3_ARCHIVE.zip`.
- Preserve finance, authentication, Supabase configuration, M-PESA/Till integration, SQL migrations, member pages, and assets.
- Keep `sendNotification` functionality in `admin-finance.js`; it is not an obsolete standalone file.
- Align OneSignal SDK initialization with the existing combined PWA/OneSignal worker at `sw.js`. The worker already imports the OneSignal v16 service-worker SDK. The previous code pointed at a missing `OneSignalSDKWorker.js` file.

## Changes made

1. `rihula-onesignal.js`: service worker path now resolves to `sw.js`, matching the existing PWA worker.
2. `sw.js`: cache name bumped to `rihula-v28-2026-12-22-onesignal-worker-alignment` to trigger updated assets after deployment.
3. Added this audit report and `RIHULA_V3_RELEASE_NOTES.md`.
4. Retired candidates are separated into the archive ZIP; no source files were permanently discarded.

## Validation results

- ZIP integrity: passed.
- Standalone JavaScript syntax: 26 files checked, zero failures.
- HTML pages in cleaned build: 42.
- Local HTML `src`/`href` references: zero missing references.
- Duplicate-ID scanner: one match is a JavaScript template literal placeholder `${r.id}` inside a generated HTML string in `personal-collections-admin.html`, not a repeated literal HTML ID in the page source.

## Not verified by static inspection

- Live Supabase RLS policies, grants, triggers, RPCs, schema compatibility, and production data.
- Real member/admin login and role separation.
- M-PESA STK Push callbacks, payment matching, duplicate callback handling, and balance updates.
- OneSignal dashboard worker path settings, actual device subscription, push delivery, and account identity linking.
- Browser-specific service-worker migration behavior for existing subscribers.

## Required staging test before production

1. Open the deployed preview and verify `sw.js` loads with JavaScript content type.
2. Verify only the intended application-scope service worker is active.
3. Test member login, logout, session expiry, and admin authorization.
4. Test contribution, withdrawal, and balance updates.
5. Test M-PESA success, cancellation, failure, timeout, and duplicate callback handling.
6. Test OneSignal permission, subscription, account linking, and a real push to a test device.
7. Test offline fallback, page navigation, mobile layout, and all key buttons.
8. Review and apply database migrations only after comparing them with the live Supabase schema and policies.
