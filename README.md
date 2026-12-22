# CRYMTON Operations · Phase 1

The default build uses Supabase and requires configuration. Begin with the [security review and development migration gates](docs/STAGING_SECURITY_REVIEW.md), [environment setup](docs/ENVIRONMENT_SETUP.md), [implementation status](docs/IMPLEMENTATION_STATUS.md) and [deployment](docs/DEPLOYMENT.md). This branch is for staging validation.

Run `npm ci`, `npm run test:db` and `npm run test:isolated` for isolated checks. Rebuild after changing public environment variables. For the original local-only browser demo set `CRYMTON_LOCAL_DEMO=1` when building and running. Add `NEXT_PUBLIC_APP_EDITION=full` for the comprehensive edition. Never enable demo mode on a hosted instance.

## Historical demo guide

# CRYMTON Operations & Inventory Management System

A working FWDP demonstration for validating CRYMTON's project, procurement, inventory, and finance workflows. The app starts with linked synthetic records and saves changes in the current browser. The Help Center and guided tutorials are part of the same workspace.

## Run locally

Requires Node.js 22 or newer and npm.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. Choose **Start product tour**, **Learn by doing**, or **Explore on my own**. In **Demo Center**, use **Enter practice mode** to try the lifecycle without changing the main demo records.

## Validate

```sh
npm run lint
npm run typecheck
npm run build
npx playwright install chromium
npm test
```

If Chromium is already installed, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to its executable path when running the tests.

## Deploy

Keep the live demo unchanged. See [Deployment](docs/DEPLOYMENT.md) for staging and eventual release to the existing Vercel project.

## Application routes

| Area | Routes |
| --- | --- |
| Operations | `/`, `/dashboard`, `/projects`, `/calendar` |
| Procurement | `/purchase-orders`, `/suppliers`, `/subcontractors` |
| Finance | `/sales`, `/billing`, `/receivables`, `/expenses` |
| Inventory and assets | `/inventory`, `/stock-transactions`, `/issuances`, `/equipment`, `/vehicles`, `/maintenance` |
| Directories and administration | `/clients`, `/personnel`, `/reports`, `/activity`, `/users`, `/settings` |
| Learning | `/help`, `/demo` |

Record tables link to detail URLs such as `/projects/PRJ-101`, `/purchase-orders/PO-701`, and `/billing/INV-301`.

See the [Office user guide](docs/USER_GUIDE.md), [Implementation status](docs/IMPLEMENTATION_STATUS.md), and [QA checklist](docs/QA_CHECKLIST.md).
