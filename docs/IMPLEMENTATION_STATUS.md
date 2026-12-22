# Production implementation status

A staging candidate is available on feature/crymton-production-v1. The default app uses the Supabase-backed registers. Both previous editions remain available for local comparison at baseline 112227a. No deployment or client data migration is part of this change.

See the [milestone matrix](PRODUCTION_IMPLEMENTATION_PLAN.md), [QA report](QA_REPORT.md), [roles](ROLES_AND_PERMISSIONS.md), [database](DATABASE_SCHEMA.md), [budget workflow](BUDGET_REQUEST_WORKFLOW.md), [accounting](ACCOUNTING_WORKSPACE.md), [notifications](NOTIFICATIONS.md) and [acceptance checks](UAT_CHECKLIST.md).

## Historical demo status

# Implementation status

The browser demo covers linked projects, purchase orders, receiving, inventory and material returns, progress billing, payment references, retention releases, expenses, client and supplier directories, subcontractor balances, assets, vehicles, maintenance, and operational reports. Users can import a previewed project worksheet, export filtered results, and print purchase orders and reports. The learning experience includes welcome, a guided tour, context help, searchable articles, glossary, feedback export, role filters, and action-driven tutorials.

## Demonstration limits and follow-up work

- Browser-local persistence and role controls simulate a single-user demo. Shared records, server-side permissions, authenticated users, durable audit history, and concurrency controls require a production service.
- Project and maintenance calendars offer month navigation and a dated agenda. Documents are external links. Vehicles support trip records, renewal reminders, and fuel expenses. Registration renewals still take place outside the app.
- Purchase orders support stocked materials and non-stock lines. Non-stock receipt costs are recorded as project expenses. The demo has no supplier disbursement ledger.
- Financial reporting uses provisional tax and stock costing rules. Tax adjustments are informational on bills. Production finance rules and workbook parity require client sign-off.
- The Excel preview imports selected project fields from the first sheet against existing clients. It leaves historical billing, supplier payments, and monthly expense migration for separate work. The consolidated tracker maps workbook concepts to a flat report.
- Tours and tutorials cover core demo tasks. The role filter groups the available tutorials without a separate learning curriculum for each staff profile.

## FWDP deployment preparation

The production application supports a configurable port, a non-root Docker runtime, Compose loopback publishing and health monitoring, and PM2 supervision. Demo fixtures are generated from `lib/seed.ts`. The private workbook in `docs/reference` is outside the public asset tree and the Docker build context. The live hostname, DNS, and Tunnel are awaiting FWDP infrastructure approval. [Self-hosted deployment](SELF_HOSTED_DEPLOYMENT.md)

Production smoke testing includes a loopback HTTPS reverse proxy with the exact planned hostname, synthetic Excel import and export, and browser persistence after reload. FWDP's live DNS, TLS certificate, edge policy, and Tunnel connectivity require validation after Chen applies the approved routing.

The production dependency audit flags the npm `xlsx` package for spreadsheet parsing advisories. The app uses it to generate downloads. Uploaded workbooks are parsed with `read-excel-file`. Review the dependency finding before opening the demo to its intended audience.

## Phase 1 edition

Phase 1 is the default presentation build on branch `feature/crymton-phase-1-demo`. Full-system commit `9ec0734` remains the reference baseline. Phase 1 adds customer POs, purchase requests and one-time conversion, individual personnel budgets and subcontractor billing. It simplifies customer billing and removes out-of-scope modules from accessible routes and Phase 1 content. See the [Phase 1 scope matrix](PHASE_1_SCOPE_MATRIX.md).

## Development integration update

The branch now includes a sixth migration for progress history, narrower administration grants and protection against self-demotion. The existing Vercel project and its production .vercel.app address remain the release target. Public signup is disabled in the latest development Auth check. Review the [staging migration runbook](STAGING_SECURITY_REVIEW.md) and verify hosted history before granting access. Use the read-only preflight in [environment setup](ENVIRONMENT_SETUP.md). Operational email is disabled until explicitly configured.
