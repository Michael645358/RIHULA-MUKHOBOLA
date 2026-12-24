RIHULA COMMUNITY CHAT PUSH UPDATE

Included files:
- member.html (updates the member.js cache version)
- member.js (sends chat messages through the authenticated Edge Function)
- supabase/functions/community-chat-send/index.ts (same function deployed to Supabase)

Supabase deployment:
The Edge Function community-chat-send has already been deployed to the connected RIHULA Supabase project with JWT verification enabled.

GitHub deployment:
Extract this ZIP into the root of the RIHULA-MUKHOBOLA GitHub repository, preserving folder paths and replacing the included files. Commit and push to the GitHub Pages branch.

Behaviour:
- Server verifies the signed-in RIHULA user against members.
- Only approved members and active admins may send a community message.
- The server writes the message to the existing public.messages table.
- The server sends Webpushr notifications to other approved members and active admins, excluding the sender.
- Push failure does not delete or undo the saved chat message.
- Existing messages table schema and existing M-Pesa/contribution workflows are not changed.

Requirements:
The existing Supabase Edge Function secrets WEBPUSHR_API_KEY and WEBPUSHR_AUTH_TOKEN must be configured. Each recipient must have enabled browser notifications and be subscribed to Webpushr on their device. Notification sound is controlled by Android/Chrome and device notification settings.

Testing:
Use two different approved member accounts/devices. Enable notifications on both. Send a message from account A and verify account B receives the alert while account A does not. Then close RIHULA on device B and repeat. Do not test with sensitive personal or payment information.
