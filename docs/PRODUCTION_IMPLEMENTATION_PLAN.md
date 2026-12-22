# Phase 1 requirements matrix

| Milestone and scope | Reused | Implemented | Verification and remaining work |
|---|---|---|---|
| 1 Foundation | Next App Router, TypeScript, Tailwind, shared button, Phase 1 labels | Original logo, Supabase SSR, invites, recovery, roles, project assignments, migrations | Isolated SQL and browser checks. Verify hosted sessions, SMTP, user management, role changes and bucket policies |
| 2 Confirmed operations | Customer, project, line item and billing concepts, worksheet columns | UUID registers, procurement batches, PO conversion, assignment ceilings, payment history and voids | SQL lifecycle, customer and project browser flows. Validate real references, report formats, concurrency and performance |
| 3 Meeting additions | Project relationships | Budget review, adjusted approval, partial releases, receipts, expenses, returns, reconciliation, accounting | SQL and browser tests. Approval and settlement defaults provisional |
| 4 Reporting and help | Existing route names, XLSX libraries, locked navigation | Filtered dashboards, exports, print, inbox, worker, guided read-only steps | Mock queue, Excel download. Validate recipient and timing policies, provider delivery and instruction coverage |
| 5 Release | Playwright and health route | Local PostgreSQL tests, protocol fixture, Excel preview, deployment and UAT guides | Hosted integration, security review, restore drill, full mobile UAT and release approval outstanding |
| Excluded | Full demo preserved locally | Locked inventory, equipment, vehicles, maintenance and advanced analytics | Production allowlist and direct URL checks. No HR, payroll, tax suite or hardware integrations |

Use [environment setup](ENVIRONMENT_SETUP.md) first. Resolve [client decisions](CLIENT_VALIDATION_ITEMS.md) in staging. Keep changes on the development branch until approved.
