# RIHULA modularisation — V2

## Member JavaScript
`member.html` loads six ordered classic scripts in place of the original monolithic `member.js`:

- `member-core.js` — original lines 1–753: Bootstrap, language, authentication state, navigation, profile and group dashboard.
- `member-contributions.js` — original lines 754–1386: Contribution history, receipts, savings statistics and savings intelligence.
- `member-personal-collections.js` — original lines 1387–1660: Personal collection summaries and collection-period refresh.
- `member-profile.js` — original lines 1661–1947: Profile security, photo upload, savings goal, dashboard and rank navigation.
- `member-messaging.js` — original lines 1948–2406: Chat, voice messages, unread counts, presence and message actions.
- `member-payments-statements.js` — original lines 2407–2981: M-PESA payment flow, contribution-day totals and PDF statements.

The six files concatenate byte-for-byte to the original `member.js`. The original file remains in the project for the separate profile pages that still reference it and as a compatibility fallback. The scripts remain classic (not ES modules) and load in blocking order to preserve the previous runtime sequence.

## CSS
The three large global stylesheets are divided into top-level-rule chunks of roughly 20–32 KB. The original filenames remain as ordered `@import` entry points, preserving existing HTML references and the original cascade order. Chunk files stay beside the original CSS files so relative asset URLs retain their base path.

## PWA cache
The service-worker cache version is incremented and the new JavaScript/CSS assets are included in the core precache list.

## Validation
- JavaScript syntax: all six modules and service worker pass `node --check`.
- CSS split integrity: each chunk sequence reconstructs its original stylesheet exactly.
- ZIP integrity: verified after packaging.
- Browser/device integration testing is still required after deployment, especially login, contribution history, messaging, M-PESA and statement downloads.

No database migrations, secrets, Edge Functions, or live Supabase settings were changed.
