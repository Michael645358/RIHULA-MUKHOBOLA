# RIHULA V3 Stability Upgrade — 24 December 2026

## Changes prepared in this release

1. **Phone-number login:** replaced the pre-authentication browser lookup of a member's email (blocked by the live members RLS policy and exposing email data) with a server-side `rihula-phone-login` Edge Function. The function resolves a unique linked member, verifies the password through Supabase Auth, checks membership status, and returns an Auth session without exposing the email address.
2. **M-Pesa status:** corrected the deployed `rehula-mpesa-status` Edge Function's incorrectly escaped `\D` and `\s` regular expressions. The function now strips non-digits correctly and extracts the Bearer token correctly. Live function version 27 is active.
3. **Community chat:** changed the chat pages to verify the real Supabase Auth session and call the server-side `community-chat-send` function. Direct client inserts and deletes were incompatible with the live messages RLS policies. Added authenticated sender IDs and a server-side delete function so members can delete only their own messages; administrators can moderate messages. Live send function version 5 and delete function version 2 are active.
4. **Voice messages:** found that the live project had no `voice-notes` storage bucket and the messages table had no `audio_url` column, so the microphone workflow could not work. The included migration creates a size-limited WebM bucket, owner-folder upload policies, sender/audio columns, and the frontend now routes voice messages through the same authenticated chat function.
5. **Member privacy:** changed member-facing and admin list queries to request explicit safe columns instead of `select('*')`, excluding the legacy `members.password` column from these browser reads. The member directory and online list now use a safe RPC without phone numbers; logout now signs out of Supabase Auth even if the online-status update fails.
6. **Public statistics and AI:** public homepage totals and the member AI helper now use aggregate/personal RPCs instead of trying to read protected group finance and member tables directly. Group net savings, personal savings/rank, member count and top-contributor answers use the matching server-side functions.
7. **Finance RPC field compatibility:** updated clients to use the actual deployed `get_finance_leaderboard` return fields (`name`, `phone`, `total_contributions`, `total_withdrawals`, `net_savings`, `member_rank`). Member-facing leaderboard calls are switched to the privacy-reduced `get_public_finance_leaderboard` RPC introduced by the included SQL migration.
8. **Legacy member creation:** disabled an unused legacy helper that wrote plaintext passwords to the members table. New account registration must use Supabase Auth.
9. **Cache refresh:** updated script references and service-worker cache version so deployed browsers fetch the changed files.

## Live Edge Function deployments completed

- `rehula-mpesa-status` — version 27, JWT verification enabled.
- `rihula-phone-login` — version 1, public login endpoint with password verification performed by Supabase Auth.
- `community-chat-send` — version 5, JWT verification enabled; text/voice message support and authenticated sender identity.
- `community-chat-delete` — version 2, JWT verification enabled; sender-only deletion for members and moderation for administrators.
- `community-chat-send` version 5 also validates voice-note URLs and records voice messages through the server-side path.

## Required database migration

Apply `RIHULA_V3_STABILITY_MIGRATION.sql` in the Supabase SQL Editor **after uploading this frontend release**. It:

- Removes only confirmed duplicate/covered RLS policies and a confirmed duplicate index.
- Optimizes selected RLS predicates.
- Updates the public aggregate statistics RPC to count both active and approved members.
- Restricts the detailed finance leaderboard (which includes phone numbers and individual gross totals) to RIHULA administrators.
- Adds a member-facing leaderboard RPC that returns names, net savings and ranks without phone numbers.

The migration does not delete member, contribution, withdrawal, M-Pesa, Till-payment, or notification rows. It runs in a transaction. It has not been applied to production yet because the matching frontend must be uploaded first.

## Validation completed

- ZIP source extracted and inspected.
- 28 standalone JavaScript files passed `node --check` before the final cache-reference updates; changed JavaScript files were rechecked after editing.
- 46 HTML pages checked; no missing local `src` or `href` references were found before the final addition of the SQL/function source files (these do not alter HTML paths).
- The existing Supabase project was confirmed active and healthy.
- Live RLS was confirmed enabled on all audited public tables; the earlier report's seven-table RLS-disabled finding is no longer current.
- Live database policies and the affected finance RPC definitions were inspected before preparing the migration.

## Still requires real-device / provider testing

- A controlled M-Pesa STK Push and callback test (success, failure, cancellation, timeout, duplicate callback).
- A real Till payment callback test and receipt-to-member matching check.
- Voice note upload/playback/deletion after the storage and messages migration is applied.
- Member AI answers and the public leaderboard after the matching RPC migration is applied.
- Phone login using an approved member account and a blocked/pending test account.
- Community chat send/read and Webpushr push delivery on two test devices.
- Leaked-password protection remains a Supabase Auth dashboard setting and must be enabled there after testing the sign-in experience.
- The existing legacy `members.password` column remains for the old-member activation flow; do not drop it until that flow is migrated and verified.

## Data protection

No existing financial or member records were deleted or modified by the frontend changes or Edge Function deployments.
