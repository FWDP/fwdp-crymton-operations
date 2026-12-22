# Phase 1 setup

## Local checks without credentials

Use Node 22 or newer in this checkout. Run `npm ci`, `npm run test:db`, `npm run lint` and `npm run typecheck`. For isolated browser tests install Chromium with `npx playwright install chromium` or set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to a local Chromium executable. Run `npm run test:isolated` with ports 3000 and 55431 free. It starts an ephemeral PostgreSQL fixture with a local Auth and REST adapter and builds the app. Rebuild with the intended environment before using that output elsewhere.

## Isolated Supabase and Preview

1. Use the existing fwdp-crymton-operations-dev project. Verify its identity in the dashboard. Review the SQL and obtain approval before running any migration. Enable the Data API for public only. Keep automatic table grants off and RLS on. Keep the ops schema private. Use the default API row limit of 1000 or at least 500.
2. Follow the [staging preflight and CLI runbook](STAGING_SECURITY_REVIEW.md). The CLI preserves migration history. Do not apply these files manually. The required order is shown below.

   - `supabase/migrations/202612010001_access.sql`
   - `supabase/migrations/202612010002_operations.sql`
   - `supabase/migrations/202612010003_workflow.sql`
   - `supabase/migrations/202612010004_delivery.sql`
   - `supabase/migrations/202612010005_documents.sql`
   - `supabase/migrations/202612010006_project_updates.sql`

   Skip seeds for the initial installation. Check that evidence is a private bucket. Check API grants with separate authenticated and anonymous requests before adding business records.
3. Copy `.env.example` to `.env.local` locally. In Codex use environment settings for variables and secure secret bindings. In Vercel use Project Settings → Environment Variables scoped to Preview for this branch. Use different values for Production when approved. Never check in local files or expose server keys through public variables.
4. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from the development project's API settings. Set `APP_URL` to the exact approved origin without a trailing slash, e.g. `http://localhost:3000` locally or the stable HTTPS preview origin. Set server-only `SUPABASE_SECRET_KEY` for admin invitations and the optional notification worker. Keep `EMAIL_MODE=disabled`. Leave `CRON_SECRET`, `RESEND_API_KEY` and `EMAIL_FROM` unset until configuring [notifications](NOTIFICATIONS.md). Leave CRYMTON_LOCAL_DEMO unset.
5. Under Authentication disable public signups, anonymous access and unused providers. Enable email/password, enforce at least 12 characters, enable rate limits and configure Site URL to match APP_URL. Allow only exact approved confirmation URLs ending in /confirm. Use separate projects for separate trust boundaries. Configure custom SMTP with a verified sender and TLS, using a test inbox for staging. Apply `supabase/invite-recovery.html` to Invite and Reset password templates. Auth emails are independent of EMAIL_MODE.
6. In Supabase Authentication → Users invite the approved first administrator using a controlled test mailbox in development. Copy the new Auth UUID. As database owner run the following after replacing the three placeholders with the exact invited Auth UUID, approved mailbox and display name. Use a private SQL Editor session. Check the returned row. Never use a public bootstrap endpoint.

```sql
insert into public.profiles (id,name,role)
select id, 'APPROVED DISPLAY NAME', 'Administrator'
from auth.users where id='AUTH UUID'::uuid
  and lower(email)=lower('APPROVED EMAIL')
  and invited_at is not null and deleted_at is null
  and not exists (select from public.profiles where role='Administrator' and active)
returning id,role;
```

7. Require exactly one returned Administrator row. If no row returns, verify the invitation, mailbox and existing profiles before continuing. Do not overwrite existing access. Start `npm run dev` locally or rebuild Preview. Open /confirm, select Invitation, enter the email and code, then set a password. Verify logout and login. Invite other approved testers through User Management and assign projects. If Auth succeeded but profile creation failed, verify the Auth identity and repair its profile in the SQL editor with the approved role before retrying.
8. Run the [UAT checklist](UAT_CHECKLIST.md). No production data or real staff emails during isolated checks.

## Configuration verification

Under Authentication → Sign In / Providers turn off **Allow new users to sign up**. Verify the public Auth settings response has disable_signup set to true. The app offers only login, invitation confirmation and recovery. These screens cannot change the hosted Auth setting. An Auth user without an active application profile has no operational access.

For this cloud workspace, set APP_URL to the exact HTTPS HTTP Preview origin when available. For machine-local development only, supply the loopback origin at startup. Do not send authentication emails pointing to a loopback address. If a public-key table probe returns PGRST205, check migration history and schema exposure before trying user workflows. Do not grant public reads to resolve that response.

Run `NODE_USE_ENV_PROXY=1 node scripts/check-supabase.mjs` with the two Supabase variables exported on this Node 24 Cloud machine. The command passes no credentials on the command line. It reads public Auth settings and checks three zero-row REST queries for denial of anonymous SELECT. A nonzero result identifies a release blocker. A pass still requires authenticated testing and review of the remaining policies.

For a local server on this machine use `NODE_USE_ENV_PROXY=1 APP_URL=http://localhost:3000 npm run dev -- --hostname 0.0.0.0 --port 3000`. For an authenticated hosted preview, enable port 3000 under HTTP Previews, replace APP_URL with the exact preview origin and set CODEX_PREVIEW_HOST to its hostname before starting. Update the development Auth URLs before testing recovery or invitation links. The proxy flag is for this cloud runtime only.
