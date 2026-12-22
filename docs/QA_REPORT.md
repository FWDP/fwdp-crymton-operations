# Phase 1 validation

Local validation used Node 24, Chromium and in-memory PostgreSQL (PGlite). No live accounts, hosted database writes, real email or client data imports were used.

| Check | Result |
|---|---|
| npm run lint, npm run typecheck, npm run build | Passed |
| npm run test:db | 12 passed including the parent test. All six migrations executed against local Auth and Storage schema substitutes |
| npm run test:isolated | 11 passed. Local Auth and REST protocol fixture with PostgreSQL, Chromium, Next production build |
| npm test after the default build and against port 3000 | 3 passed and 8 fixture-only tests skipped in each run |

SQL tests cover denied anonymous access, assignment scope, budget isolation, self-approval, revision, partial release, expenses, returns, close, rejection, procurement conversion, billing and payment limits, duplicate references, voids, deactivation, rename, subcontractor caps, evidence visibility, inbox and mock delivery deduplication. The browser fixture tests sign-in, logout, customer editing, Excel download, project creation, budget submission and accounting visibility. Anonymous checks include 390, 820 and 1440 pixel widths, blocked future routes, private workbook URLs and process health.

The fixture does not validate actual hosted token issuance, refresh, signup restrictions, invitations, resets, Supabase Storage uploads or delivery through SMTP and Resend. Confirm these in Preview. Complete [UAT](UAT_CHECKLIST.md), including cross-role browser workflows, concurrent requests, report reconciliation, import edge cases, restore and security review. Test representative data volumes because pages currently retrieve all RLS-visible records in batches and render reports in the browser.

The preserved local Phase 1 edition also passed all 12 checks with CRYMTON_LOCAL_DEMO=1, including four navigation widths. Zustand logged unavailable browser storage in Node-only model checks. The default build was restored afterward. The full-system edition passed all 11 checks.

## Follow-up verification

- Isolated tests include failed login, a recovery service outage, invitation and recovery code screens, password setup, HTTP-only session cookies and role-specific dashboard rendering at phone, tablet and desktop widths. The protocol fixture does not send emails or test hosted password persistence.
- Progress tests cover unassigned access denial, stale writes, direct editor validation, audit attribution and physical completion rules. Direct self-demotion or self-deactivation is blocked for administrators.
- Development Auth settings were reachable with the publishable key. Email was enabled, anonymous sign-in disabled and unrestricted signup disabled. The API returned PGRST205 for profiles, records and project_updates. These are deployment blockers. A missing relation in the API schema cache does not prove that a database table is absent or that RLS works.
- No hosted migrations, live email, account creation, real imports or Vercel changes were performed. The server responded on the Cloud machine on port 3000, with sign-in, confirmation and health returning 200 and the excluded inventory route returning 404.

## Security review evidence

The additional database assertions cover anonymous grants, identity sequence permissions, current-user versus privileged functions, accounting header-only access, buyer isolation, direct privilege changes, administrator audit protection and the effect of permissive Storage policies. Browser tests now include direct route denials with purchasing, accounting and disabled accounts, using separate fixture identities and transaction-local RLS subjects.

Supabase CLI 3.7.0 applied the ordered migrations to a disposable local PostgreSQL 17 instance with substitute Auth and Storage schemas. The migration list matched all six versions and the next dry run was empty. All 13 application tables had RLS. Both read-only SQL checks returned zero findings locally. The hosted project still requires owner-side preflight and validation. See [security review and migration runbook](STAGING_SECURITY_REVIEW.md).
