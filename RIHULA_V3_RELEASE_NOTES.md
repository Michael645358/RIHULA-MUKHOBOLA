# RIHULA V3 cleaned release — 22 December 2026

## Changes in this package
- Retained the existing GitHub Pages root layout and all functional pages.
- Retired only clearly obsolete alternate admin pages/styles, unreferenced legacy styles, backup files, and nested ZIP artifacts from the deployable root. Retired files are preserved in the separate RIHULA_V3_ARCHIVE.zip.
- Aligned OneSignal initialization with the existing combined PWA worker (`sw.js`) instead of referencing a missing `OneSignalSDKWorker.js`.
- Bumped the service-worker cache name to `rihula-v28-2026-12-22-onesignal-worker-alignment`.
- Preserved Supabase configuration, authentication, finance, M-PESA/Till code, SQL migrations, existing pages, and image assets.

## Important deployment notes
- This is a cleaned frontend package, not proof that production Supabase policies, Edge Functions, Daraja callbacks, or OneSignal delivery are correct.
- Before publishing, verify OneSignal Dashboard configuration uses the Custom Code setup and does not override the worker path with a separate root worker.
- Test on a staging copy first: login/logout, member/admin access, contribution, withdrawal, M-PESA success/failure/cancel, push subscription, offline fallback, and mobile navigation.
- Do not apply SQL migrations automatically. Review them against the live schema first.

## Preserved layout decision
Runtime files remain in the repository root because current static pages use relative paths and GitHub Pages deployment. A future folder migration should be done only with a build system or a complete path rewrite.
