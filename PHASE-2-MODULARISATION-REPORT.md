# RIHULA Phase 2 — Member JavaScript modularisation

## What changed
- Split the active `member.js` source into six ordered classic-script files under `modules/member/`.
- Updated `member.html` to load those six files in the exact location where `member.js` was previously loaded.
- Preserved the original root `member.js` as a rollback/reference copy; it is no longer the active member-page entry script.
- Kept the existing Supabase, auth, database guard, finance, AI, achievements, UI, operations, WebPushr, native-navigation and icon-polish loading order unchanged.
- No SQL, Supabase settings, credentials, payment endpoints, service-worker logic, or data were changed.

## Exactness check
The six generated files concatenate byte-for-byte to the original `member.js` source. Older root-level split files were not trusted as source because the contribution and payment/statements sections differed from the active monolith.

## Module order
1. `member-core.js` — lines 1–753
2. `member-contributions.js` — lines 754–1386
3. `member-personal-collections.js` — lines 1387–1660
4. `member-profile.js` — lines 1661–1947
5. `member-messaging.js` — lines 1948–2406
6. `member-payments-statements.js` — lines 2407–end

These remain classic scripts, not ES modules. The application uses inline-handler functions and shared globals across scripts. ES-module conversion requires a separate export/API migration and could break inline handlers.

## Validation
- Each generated JavaScript file passed `node --check`.
- All local script references in HTML resolve to files in the project.
- The original root `member.js` remains available for rollback.
- Browser, Supabase, M-Pesa, notification and authentication smoke tests remain necessary against the deployed site. Static checks do not prove live service behaviour.

## Rollback
In `member.html`, remove the six `modules/member/*.js` script tags and restore:

```html
<script src="member.js?v=20261224-chat-privacy-v3"></script>
```

Do not delete root `member.js` until the deployed member page passes real-device testing.
