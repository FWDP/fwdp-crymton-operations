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

Use Node.js 22 on FWDP infrastructure. [Deployment](docs/DEPLOYMENT.md) covers Docker Compose, PM2, and the planned Cloudflare Tunnel origin.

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
