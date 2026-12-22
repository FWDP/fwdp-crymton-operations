# Phase 1 validation

Local validation used Node 24, Chromium and in-memory PostgreSQL (PGlite). No live accounts, hosted database writes, real email or client data imports were used.

| Check | Result |
|---|---|
| npm run lint, npm run typecheck, npm run build | Passed |
| npm run test:db | 6 passed including the parent test. All five migrations executed against local Auth and Storage schema substitutes |
| npm run test:isolated | 4 passed. Local Auth and REST protocol fixture with PostgreSQL, Chromium, Next production build |
| npm test after an unconfigured default build | 2 passed, 2 fixture-only tests skipped |

SQL tests cover denied anonymous access, assignment scope, budget isolation, self-approval, revision, partial release, expenses, returns, close, rejection, procurement conversion, billing and payment limits, duplicate references, voids, deactivation, rename, subcontractor caps, evidence visibility, inbox and mock delivery deduplication. The browser fixture tests sign-in, logout, customer editing, Excel download, project creation, budget submission and accounting visibility. Anonymous checks include 390, 820 and 1440 pixel widths, blocked future routes, private workbook URLs and process health.

The fixture does not validate actual hosted token issuance, refresh, signup restrictions, invitations, resets, Supabase Storage uploads or delivery through SMTP and Resend. Confirm these in Preview. Complete [UAT](UAT_CHECKLIST.md), including cross-role browser workflows, concurrent requests, report reconciliation, import edge cases, restore and security review. Test representative data volumes because pages currently retrieve all RLS-visible records in batches and render reports in the browser.

The preserved local Phase 1 edition also passed all 11 Playwright checks with CRYMTON_LOCAL_DEMO=1, including four navigation widths. Zustand logged unavailable browser storage in Node-only model checks. The default build was restored afterward. The full-system edition was not tested.
