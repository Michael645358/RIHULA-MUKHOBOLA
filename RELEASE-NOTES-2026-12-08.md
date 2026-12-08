# RIHULA release notes — 8 December 2026

## Included
- Added `rihula-layout-stability.css`, a final responsive layout layer for the main member, admin, contribution, member-list, and authentication screens.
- Reduced common mobile horizontal overflow risks, constrained cards and form controls to their containers, and added safe table scrolling.
- Preserved the member dashboard's existing five-item bottom navigation while reserving enough page space beneath it.
- Added `PROJECT-STRUCTURE.md` to explain where project files belong. Runtime files were not moved because the current static site depends on root-relative paths.
- Updated the service-worker cache version to `rihula-v15-2026-12-08-layout-stability` so deployed browsers fetch the new stylesheet.

## Preserved
- Supabase URL, keys, client initialization, authentication scripts and callback paths.
- M-Pesa / Daraja frontend code and payment endpoints.
- Existing HTML IDs, JavaScript handlers, page routes, and database SQL files.

## Validation
- All standalone JavaScript files passed `node --check`.
- 42 HTML pages checked: no duplicate IDs and no missing local `src` / `href` references.
- All linked local stylesheets exist.
- Live Supabase, login, M-Pesa and browser-device behavior still require deployment testing; static checks cannot prove live service behavior.
