# RIHULA project map

This release keeps the current GitHub Pages root paths intact. **Do not move the live HTML, CSS, or JavaScript files into subfolders yet**: the pages use relative URLs, and moving files before updating every reference can break login, Supabase, images, payments, and navigation.

## Where to find things

| Area | Main files |
|---|---|
| Member experience | `member.html`, `member.js`, `member-premium.css`, `member-operations.css` |
| Admin dashboard | `admin.html`, `admin.js`, `admin-auth.js`, `admin-dashboard-3.css` |
| Alternate admin dashboard | `admin-1.html`, `admin-dashboard.css` |
| Authentication | `login.html`, `register.html`, `forgot-password.html`, `reset-password.html`, `auth-callback.html`, `custom-auth.js`, `supabase.js` |
| Contributions and payments | `record-contribution.html`, `record-contribution.js`, `edit-contribution.html`, `finance.js`, `withdrawal-fix.js` |
| Member and finance records | `all-members.html`, `pending-members.html`, `online-members.html`, `admin-finance.html`, `leaderboard.html` |
| Community | `chat.html`, `chat.js`, `whatsapp.html`, `whatsapp.js`, `gallery.html`, `gallery.js` |
| Shared styles | `style.css`, `rihula-modern-design.css`, `rihula-v3-ui.css`, `rihula-modern-polish.css`, `rihula-layout-stability.css` |
| Images and branding | `images/` |
| Database setup and policies | `*.sql` files in the project root |
| Setup notes and reports | `*.md`, `*.txt` files in the project root |
| Service worker / PWA | `sw.js`, `manifest.json`, `offline.html` |

## CSS loading order

The page-specific stylesheet(s) load first. Shared design layers load after them. `rihula-layout-stability.css` is the final, small responsive safety layer on the main member, admin, contribution, member-list, and authentication screens.

## Safe future folder layout

When the project is migrated to a build system that rewrites asset paths, use:

```text
rihula/
  pages/
  assets/
    css/
    js/
    images/
  database/
  docs/
  pwa/
```

Until then, keep the existing root files and paths. This avoids breaking the deployed static site.

## Important

- Do not upload `.bak` files as active scripts or rename them to `.js`.
- Do not delete SQL setup files until the live Supabase schema and policies have been verified.
- Do not change `supabase.js`, payment functions, authentication triggers, or database policies as part of a visual overlap fix.
