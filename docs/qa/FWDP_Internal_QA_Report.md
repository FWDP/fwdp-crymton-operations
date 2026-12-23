# FWDP internal QA | CRYMTON Phase 1

## SSO follow-up · 2026-12-23 07:01 UTC

**NOT READY FOR CLIENT UAT.** The previous network denial is resolved. The protected Preview redirected to Vercel and the login page loaded over HTTPS. No additional denied hostname was observed. Cloud Chrome could not initialize the requested tab. An authorized operator must complete private sign-in on the Mac. The next identity-provider steps and CRYMTON session remain unverified.

Remote `eda115dea894790d0559ebb28ee6443806c99d0b` remained unchanged. Local work resumed from `b651fe7`. GitHub reported Vercel success for deployment `ARg4tig7hdLFW93qCMhjqrLYPLn3`. Only the protected entry point was tested. Verify the served deployment in Vercel before writing data.

QA-35 through QA-40 remain blocked or deferred. The 35 passes, zero failures and eight corrected findings stand. No local suites repeated, business emails sent, hosted data changed or deployments triggered. Follow the [Mac procedure](MAC_HOSTED_QA.md) and return only redacted observations using the Mac evidence sheet in the test workbook. [SSO evidence](evidence/sso-eda115d.txt)


## Previous hosted retry · 2026-12-23 UTC

**NOT READY FOR CLIENT UAT.** Local and remote feature HEAD matched `eda115dea894790d0559ebb28ee6443806c99d0b` with a clean initial tree. GitHub reported [Vercel success](https://vercel.com/gengineerings-projects/fwdp-crymton-operations/ARg4tig7hdLFW93qCMhjqrLYPLn3) for this SHA and linked the tested branch alias. The protected application revision could not be independently confirmed.

The active allowlist included the exact alias. After two initial tunnel denials, HTTPS reached Vercel protection on all four routes. Each returned 302 to vercel.com/sso-api. Both attempts to follow the redirect stopped at proxy CONNECT 403. Managed browser initialization also failed. No application login, health response or authenticated database operation was observed. The separate read-only development Supabase checks passed again.

B01 remains open at the SSO step. QA-35 through QA-40 remain blocked or deferred. The accepted 35 passes, zero failures and eight corrected findings are unchanged. No new application defect established. No hosted writes, email sends, restore, migrations or local regression reruns.

Allow HTTPS to `vercel.com` for authorized SSO or follow the [Mac testing procedure](MAC_HOSTED_QA.md). Keep protection enabled. See [sanitized evidence](evidence/hosted-eda115d.txt).

## Earlier checkpoint

**NOT READY FOR CLIENT UAT.** Hosted user workflows remain unverified. The Cloud network refused the protected preview connection. Anonymous development API checks passed. No hosted writes were attempted.

## Results at 8d60bc4

The [results workbook](CRYMTON_Phase_1_Test_Results.xlsx) groups 41 checks into 35 passed, 0 failed and 6 blocked. This counts 17 Chromium cases, 13 database subtests, one locking test, one combined build gate, one dependency audit and two hosted read-only checks. The [defect register](CRYMTON_Defect_Register.xlsx) tracks eight corrected findings and one high-priority environment blocker.

| Execution | Actual result | Evidence |
|---|---|---|
| Isolated production build, Chromium | 17 passed, 0 skipped | [Browser log](evidence/browser.txt) |
| PGlite with six migrations | 13 subtests and parent passed | [Database log](evidence/database.txt) |
| PostgreSQL 17.12, two sessions | One payment committed, competing excess payment rejected | [Locking result](evidence/concurrency.txt) |
| Lint, type checking, both builds and default smoke tests | Passed. Default run had 3 passes and 14 fixture-only skips | [Build log](evidence/build.txt) |
| Development API and Preview | Auth flags and anonymous denials verified. Preview blocked | [Hosted log](evidence/hosted.txt) |

## Fictional project QA-Orchid

Accounting issued PHP 350,000 against the customer order and collected PHP 255,000. Accounting and the parsed Excel invoice agreed on **PHP 95,000 outstanding**. The project contract was PHP 350,000. The report counts ordered or delivered materials, active subcontract commitments and posted employee expenses. These are project-wide totals even when a report filters individual transactions.

| Cost component | PHP |
|---|---:|
| Delivered equipment and materials | 120,000 |
| Subcontract, including a 30,000 personnel allocation | 60,000 |
| Personnel expenses | 20,000 |
| **Direct costs** | **200,000** |
| **Gross project profit before overhead and taxes** | **150,000** |

The PHP 60,000 vendor invoice and PHP 30,000 partial settlement did not increase cost. Management adjusted the PHP 25,000 request to PHP 22,000. Finance released PHP 22,000. The first close failed with PHP 2,000 unaccounted for. Returning it allowed closure with zero outstanding. Neither the release nor the return counted as an additional expense. Project details and numeric Excel cells matched. The metric uses contract value, so it does not measure cash flow or recognized revenue.

## Permissions exercised locally

| Identity | Allowed | Denied or constrained |
|---|---|---|
| Administrator | Mock invitation, role change, directory, assignment and access management | Own approval, self-demotion, linked customer archive and audit deletion |
| Management | Review and approve another user's request, view Accounting | User administration, own role elevation and customer creation |
| Project Staff | Access after assignment, submit purchase request | Same project before grant and after revocation, Accounting, own role elevation |
| Purchasing Staff | Supplier, conversion, delivery | Second conversion, hidden invoices, collections, role grants and private receipt |
| Accounting Staff | Billing, payments, releases, return, reconciliation and Excel | Unbalanced closure, excess collections, supplier and request details |
| Requesting Personnel | Own budget, receipt, expense, reconciliation and inbox | Other requester's records, approval and supplier orders |

The browser used Next.js server actions, local Auth and Storage protocol doubles and actual migrated SQL policies. The upload test checks invalid signature rejection, permitted download and buyer denial. It does not prove hosted file fidelity. Account activation and recovery exercised code entry, password form, session cookie flags and denial paths. The mock does not persist real passwords or simulate token rotation. Mock outbox selection and deduplication passed. Live business delivery stayed disabled.

## Usability and residual risk

- Chromium verified project page width and loaded images at [390](evidence/project-390.png), [820](evidence/project-820.png) and [1440](evidence/project-1440.png) pixels. Wide tables and mobile navigation scroll horizontally. Mobile keyboard focus, empty search, duplicate feedback, duplicate workbook rows, cancelled import and walkthrough progression were exercised. Full screen-reader, touch, loading-state and cross-browser coverage remains open.
- Corrected omitted financial totals, invalid parent choices, three-decimal quantity entry, duplicated detail fields and text-formatted fixture amounts. Test the complete selector matrix, printed reports, CSV escaping edge cases, deadline filters, full settlement, multiple partial releases, overspending policy, revision after return and every tutorial step before sign-off.
- A buyer can change quantities during conversion. The scenario changed a PHP 100,125 request into a PHP 120,000 PO. Confirm the permitted variance and reapproval policy with the business owner. No new approval limit was imposed. Confirm invoice caps, overspend treatment and partially funded closure rules against the [decision list](../CLIENT_VALIDATION_ITEMS.md).
- Hosted identity lifecycle, database permissions, Storage, recovery drill, mail provider failure handling and all critical hosted workflows remain open. See [staging actions](CRYMTON_Staging_Validation_Report.md). No client documentation was generated.

## Dependency follow-up

GitHub reported six alerts on the default branch. The integration could not inspect the individual Dependabot alerts. The feature lockfile independently showed three affected packages. We patched cross-spawn and minimatch in the development toolchain, replaced SheetJS with write-excel-file for exports and used the existing read-excel-file reader for verification. The shared local demo export helper uses the new writer too. The deployed demo and main were left untouched. The [feature audit](evidence/dependencies.txt) now reports zero known vulnerabilities. This cannot close or reconcile the default branch alerts. The repository owner should review those separately.

As additional checks outside the 41 workbook cases, the full local demo passed 11 tests and the Phase 1 demo passed 12. A local Zustand storage warning occurred during the Phase 1 run without a failed assertion. The default build was restored afterward. The isolated lifecycle test also verified CSV cost and profit values.
