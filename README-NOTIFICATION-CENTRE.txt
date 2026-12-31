RIHULA NOTIFICATION CENTRE PATCH

Files to replace in the existing GitHub Pages project:
1. member.html
2. member-operations.js
3. member-operations.css

What this patch adds:
- Notification bell in the member dashboard header.
- Live unread counter (updates from Supabase Realtime when the table is available in the Realtime publication).
- Bell opens the existing member notification page/panel.
- Category filters: All, Bank account alerts, Transaction alerts, Reminders,
  Marketing, Service updates, and Events.
- Read/unread styling and Kenyan date/time display.
- Existing mark-as-read, mark-all-as-read, soft-delete, and clear-all actions retained.

Database:
- No new table or SQL migration is required by this UI patch.
- The existing notifications table and deleted_at column are used.
- If the existing RIHULA_NOTIFICATION_MANAGEMENT_MIGRATION.sql has not been run,
  review and apply that existing migration first; it adds deleted_at and scoped update permissions.

Safety:
- Notification queries remain scoped to the signed-in member's recipient_auth_id.
- This patch does not change contributions, M-PESA, withdrawals, authentication,
  admin permissions, or push notification provider configuration.

After replacing the files, clear/refresh the browser cache and sign in as a member.
