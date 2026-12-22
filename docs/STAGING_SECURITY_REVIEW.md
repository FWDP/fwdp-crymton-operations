# Development migration decision

**NOT READY for hosted application until the target checks below pass.** The six files are locally verified as a fresh install. Hosted migration history and existing objects have not been inspected with owner access. The development Data API returned PGRST205 for profiles, records and project_updates. That response cannot establish a clean schema. No hosted migration or account change was made.

The branch stays local by owner decision. A local checkout can run the approved CLI workflow without pushing Git. This procedure never targets Vercel or the production database.

## What changed and what was checked

| Order | Dependencies and controls |
|---|---|
| 202612010001_access.sql | Requires Supabase Auth users, auth.uid() and platform roles. Creates ops, profiles, role capabilities, organization, categories, audit and the preference RPC. Accounting receives order_summary instead of procurement. |
| 202612010002_operations.sql | References profiles, categories and records. Parent, project and party FKs are checked against module and project in the transaction function. Project membership and separate contract visibility are enforced by RLS. PO summaries expose order headers. Request rows, supplier directory and lines require procurement. |
| 202612010003_workflow.sql | Requires 001 and 002. Locks and validates rows, denies cross-project writes, records conversion and release history and checks notification recipients. Private helpers have no client execution grants except the three identity-bound policy wrappers. |
| 202612010004_delivery.sql | Requires inbox and workflow totals. Only the service worker can invoke the public reminder and delivery functions among API roles. It checks the intended recipient without modifying JWT claims. |
| 202612010005_documents.sql | Requires Supabase Storage and record RLS. Creates one private evidence bucket. Restrictive policies constrain broader permissive policies, deny anonymous access and block authenticated overwrites and deletes. The application also checks record scope on upload and download. |
| 202612010006_project_updates.sql | Requires records, profiles, audit and history. Revision-checked progress, completion constraints and immutable site history. Restricts profile and settings columns and prevents an administrator changing their own access. |

The review revised 001–005 in place for an unapplied baseline. If **any** version was already applied, stop. Compare the deployed SQL and history against the previous commit and prepare a new forward migration. Never mark changed files as applied, edit migration history or blindly rerun these scripts. SQL ownership and managed platform administrators remain trusted. Audit data resists ordinary application changes but is not tamper-proof against database owners.

The server verifies the Auth user and matching active profile, checks route and module access, validates admin actions and uses the user session for business operations. Secure cookies require HTTPS in hosted environments. The server-only Supabase secret is used for Auth invitations and the protected notification worker. The read-only source checks found no administrative key in the client. Project-level RLS remains authoritative for direct API calls. Export buttons do not prevent copying authorized data.

## Before applying anything

1. Use the reviewed local checkout. Check `git branch --show-current`, `git status --short` and `git log -1 --oneline`. Require the reviewed commit on `feature/crymton-production-v1` with no pending changes. Use a trusted workstation with Node 24 and the Supabase CLI. Commands below pin the tested CLI 3.7.0.
2. Open the dashboard for **fwdp-crymton-operations-dev** and verify project reference `gfxnotuborjctcgrbiua`. Check backups and record the recovery point if any existing data matters. Confirm no other migration runner is active. Leave public signup and anonymous sign-in disabled. Require email confirmation, controlled SMTP and explicit redirect URLs. Expose only the required public API schema. Never expose ops.
3. Run [staging-preflight.sql](../scripts/staging-preflight.sql) in the development SQL Editor as owner. It only reads metadata and bucket names. Require zero rows. Check Storage RLS, unrelated policies, custom triggers and existing objects before proceeding. An error or a collision means stop for review.
4. Authenticate interactively using your own authorized Supabase account. Keep tokens, database passwords and connection strings out of command arguments, source files and chat. Use the secure CLI prompt or an injected SUPABASE_DB_PASSWORD where required. A publishable key cannot administer migrations. Use the explicit project reference for every operation. Do not use auto-confirm.

```sh
npx --yes supabase@3.7.0 --version
npx --yes supabase@3.7.0 login
export PGSSLMODE=require
unset SUPABASE_YES
npx --yes supabase@3.7.0 migration list --remote=gfxnotuborjctcgrbiua
npx --yes supabase@3.7.0 db push --remote=gfxnotuborjctcgrbiua --dry-run --skip-vault
```

The npm option before the package name only permits installation of the pinned CLI. Do not append a CLI confirmation flag. Expect exactly the six local versions listed above, empty remote history on a fresh target and exactly those six pending migrations with no seeds, roles or Vault changes. Do not use reset, repair, include-all or include-seed. Stop for missing or extra versions, partial installs, uncertain ownership or any unexpected target.

## Only after separate approval to migrate development

From the same checkout and shell, recheck the target on the confirmation screen. Apply through the CLI once. Do not also paste the migration files into the SQL Editor.

```sh
npx --yes supabase@3.7.0 db push --remote=gfxnotuborjctcgrbiua --skip-vault
npx --yes supabase@3.7.0 migration list --remote=gfxnotuborjctcgrbiua
npx --yes supabase@3.7.0 db push --remote=gfxnotuborjctcgrbiua --dry-run --skip-vault
```

Require six matching local and remote versions and no remaining work. On any failure, preserve logs without credentials and inspect both history and schema before further changes. Do not assume all six files rolled back. Resolve discrepancies with a reviewed forward fix.

## Hosted validation checklist

- [ ] Run [staging-validation.sql](../scripts/staging-validation.sql) in the same development project. Require no findings. Verify 13 public app tables with RLS, locked definer search paths and no anonymous grants. Confirm evidence is private with the configured file limits.
- [ ] With the development public variables exported, run `node scripts/check-supabase.mjs` (add NODE_USE_ENV_PROXY=1 on the cloud machine). Require Auth settings to pass and anonymous SELECT to be denied. Missing tables are not a passing result.
- [ ] Use [first administrator setup](ENVIRONMENT_SETUP.md). Verify the invitation, recovery and logout in separate browser sessions. Test expired codes, refresh, disabled profiles and immediate assignment revocation with an existing session.
- [ ] Use approved test identities only. Assign two different projects. Compare browser, direct Data API, RPC, report and notification visibility. Test a requester against someone else's budget and receipts. Verify Purchasing has no billing, payments, budgets or contract values. Verify Accounting has only assigned order headers and no request lines, supplier register or approval authority by default.
- [ ] Reject unauthorized role changes, self-approval, stale revisions, duplicate payments and excess releases. Check history and administrator audit attribution. Verify concurrent submissions cannot exceed available balances.
- [ ] Check direct Storage requests and the application's evidence API. Deny retrieval, upload, overwrite and deletion by unauthorized users. Test authorized uploads and downloads. Direct Storage calls bypass application file signature checking. Require scanning before untrusted uploads.
- [ ] Leave operational email disabled. Check the cron endpoint rejects unauthenticated calls. Test sender verification, retries and recipient revocation separately in an approved sandbox. Finish [UAT](UAT_CHECKLIST.md) and a restore drill before production.

## Git and deployment controls

GitHub reported main as the default and only remote branch, a successful Vercel status on main, and the built-in CodeQL workflow. No repository workflow, package lifecycle hook, Supabase config or Vercel config automatically applied migrations. A Git dry run created no remote ref. GitHub denied webhook inspection. The project-specific Vercel and Supabase integration settings were not accessible.

Before authorizing a later push, check GitHub Settings → Webhooks and installed applications for push handlers. In Vercel confirm the production branch is main, the feature branch is ignored or Preview-only, Preview has isolated keys, and build commands cannot run migrations. In Supabase check GitHub integration, branching and deploy-to-production settings for all linked projects. Confirm no automatic schema application on feature pushes. Keep the existing live demo and its .vercel.app address unchanged.
