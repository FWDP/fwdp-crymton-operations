# Phase 1 setup

## Local checks without credentials

Use Node 22 or newer in this checkout. Run `npm ci`, `npm run test:db`, `npm run lint` and `npm run typecheck`. For isolated browser tests install Chromium with `npx playwright install chromium` or set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to a local Chromium executable. Run `npm run test:isolated` with ports 3000 and 55431 free. It starts an ephemeral PostgreSQL fixture with a local Auth and REST adapter and builds the app. Rebuild with the intended environment before using that output elsewhere.

## Isolated Supabase and Preview

1. Create or select an approved empty development project. Enable the Data API for public only. Keep automatic table grants off and RLS on. Keep the ops schema private. Use the default API row limit of 1000 or at least 500.
2. Run the following files in the Supabase SQL editor as owner, once each, in order. Stop on any error. For CLI-managed environments use the same files through the migration runner instead. Never mix both approaches on the same database.

   - `supabase/migrations/202612010001_access.sql`
   - `supabase/migrations/202612010002_operations.sql`
   - `supabase/migrations/202612010003_workflow.sql`
   - `supabase/migrations/202612010004_delivery.sql`
   - `supabase/migrations/202612010005_documents.sql`

   Only on development or staging, optionally run `supabase/staging-seed.sql`. Check that evidence is a private bucket. Check API grants with separate authenticated and anonymous requests before adding business records.
3. Copy `.env.example` to `.env.local` locally. In Codex use environment settings for variables and secure secret bindings. In Vercel use Project Settings → Environment Variables scoped to Preview for this branch. Use different values for Production when approved. Never check in local files or expose server keys through public variables.
4. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from the development project's API settings. Set `APP_URL` to the exact approved origin without a trailing slash, e.g. `http://localhost:3000` locally or the stable HTTPS preview origin. Set server-only `SUPABASE_SECRET_KEY` for admin invitations and the optional notification worker. Keep `EMAIL_MODE=mock`. Leave `CRON_SECRET`, `RESEND_API_KEY` and `EMAIL_FROM` unset until configuring [notifications](NOTIFICATIONS.md). Leave CRYMTON_LOCAL_DEMO unset.
5. Under Authentication disable public signups, anonymous access and unused providers. Enable email/password, enforce at least 12 characters, enable rate limits and configure Site URL to match APP_URL. Allow only exact approved confirmation URLs ending in /confirm. Use separate projects for separate trust boundaries. Configure custom SMTP with a verified sender and TLS, using a test inbox for staging. Apply `supabase/invite-recovery.html` to Invite and Reset password templates. Auth emails are independent of EMAIL_MODE.
6. In Supabase Authentication → Users invite the approved first administrator using a controlled test mailbox in development. Copy the new Auth UUID. As database owner run the following after replacing both placeholders. Check the returned row. Never use a public bootstrap endpoint.

```sql
insert into public.profiles (id,name,role)
select id, 'APPROVED DISPLAY NAME', 'Administrator'
from auth.users where id='AUTH UUID'::uuid
returning id,role;
```

7. Start `npm run dev` locally or rebuild Preview. Open /confirm, select Invitation, enter the email and code, then set a password. Verify logout and login. Invite other approved testers through User Management and assign projects. If Auth succeeded but profile creation failed, verify the Auth identity and repair its profile in the SQL editor with the approved role before retrying.
8. Run the [UAT checklist](UAT_CHECKLIST.md). No production data or real staff emails during isolated checks.
