RIHULA MEMBER PROFILE UPGRADE
=============================

This update is based on the uploaded rihula (2).zip project.

FILES TO REPLACE (3)
1. member.html
2. member.js
3. member-premium.css

WHAT CHANGED
- Refreshed member identity area with member ID and account status.
- Added editable member display name. Registered phone is read-only to avoid breaking the phone-keyed member/finance records.
- Added profile completeness checklist and progress indicator.
- Improved savings goal view with current balance, remaining amount, target and progress.
- Added direct access to contribution history and secure password recovery page.
- Added a shortcut to the existing contribution history and kept the Wednesday/Saturday personal collection tracker intact.
- Reused the existing savings insights, six-month contribution/withdrawal chart and annual report logic.
- Updated cache-busting versions so the browser requests the new HTML/CSS/JS.

INSTALLATION
1. Back up the current three files.
2. Extract this ZIP.
3. Replace those three files in the same project folder as the originals.
4. Upload/deploy the files together.
5. Refresh the member page. If an old page remains, close the preview/browser tab and reopen it.

IMPORTANT
- No SQL migration is required.
- No existing contribution, withdrawal, personal collection, group goal or M-PESA records are changed.
- Phone-number changes are intentionally not enabled in the member page because the current project uses phone numbers to associate member and finance records. An administrator should handle verified phone changes.
- Password changes use the existing reset-password.html route; this update does not write passwords directly from the profile screen.
- Test name saving, profile photo upload, goal saving, personal collection totals and savings chart with a test member account after deployment.
