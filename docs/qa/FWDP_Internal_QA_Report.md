# FWDP internal QA | CRYMTON Phase 1

## READY FOR CLIENT UAT — Internal QA Cleared and UI/UX Finalized.

[Controlling decision and release limits](UAT_CLEARANCE.md) • 24 December 2026. Restart and reuse resolved second issuance. Verified local logout, later grant unattributed. Protected synthetic UAT only. No further lifecycle run requested.

## Superseded history


### 24 December 2026 • Earlier hold for session attribution

[Authentication review](evidence/security/558d15b-review.md) at 558d15b supersedes the checkpoints below. Local logout and dashboard denial passed. The 02:05:54 grant has no session attribution in the supplied data. Verify the second delivery time while reviewing provider events. [Optional read-only correlation](../../scripts/staging-session-correlation.sql) is limited to available audit fields. Do not repeat the workflow. Frozen source hashes matched. No production changes or client release.

### Historical checkpoints


**Current decision • NOT READY** — [Purchasing evidence](evidence/security/159b8a9.json) reconciled. QA-37 scoped HTTP checks passed. Use [final authentication only](FINAL_AUTH.md) for QA-36. Supersedes the recovery procedures and gate assessments below.


**Latest private checkpoint • 65b59c4** — [Targeted recovery only](AUTH_RECOVERY.md). Current B login, rotation, code acceptance, keyboard, route denial and mail receipt verified. Prior and replay refusals require review. Expiry incomplete, continuity and final logout pending. QA-36 and QA-37 partial. Earlier instructions below are historical.


**QA-36 remains partial.** [Operator correction](evidence/security/attempt-1a4eca3.json) supersedes the uncertain previous-password PASS. Code tests were skipped and the session check stopped at currentLogin. Use the [current-password-first procedure](MAC_HOSTED_QA.md). A generic refusal requires provider review. Retain all valid earlier evidence.


## Current checkpoint • hosted 007 passed and UI frozen

**NOT READY FOR CLIENT UAT.** The [hosted SQL result](evidence/finance/hosted-007.json) closes D09 and D10. Two screenshots show one PASS row. Three P1001 and two P1002 rejections matched the proof at 9cf39a1. Releases of 15 and 25, closure, conversions of 100 and 89.99, settlement, stored attribution and rollback succeeded. Project and SHA came from the operator. The original inline images could not be copied into the workspace. The exact transcript and SQL digest are archived. No new migration or financial replay is needed.

The [UI source freeze](evidence/ui/freeze.json) is 9cf39a14c52ffe0125ff7071e8ff34196dd8c730. This pins the reviewed interface independently of the open security gate. [One private session](MAC_HOSTED_QA.md) remains for credential and session edge cases and direct authenticated HTTP evidence. Client documentation remains on hold.

 [Operator confirmation](evidence/hosted/QA2b72a091c621-operator.json) reports 10/10 hosted read-only checks passed at 0d0a88153dd9a6640b5d0b83eb4498af21c2ace3, seven matching migrations, successful 007 dry run and execution, guard installed and all three exception counts zero. [QA2b72a091c621 results](evidence/hosted/QA2b72a091c621/results.json) now independently checked against the supplied ZIP. All ten stages passed including private receipt bytes and denial, six-role routing, revoked access, conversion, subcontract balance, budget history, single receipt, notification visibility, print media, Excel and CSV. The deployment SHA is operator-confirmed. The executable and UI are unchanged. The archive does not exercise new writes.

[Financial data](evidence/hosted/QA2b72a091c621/financial.json) matches QA50ae9ac5da98 in all 13 stored fields. The [budget](evidence/hosted/QA2b72a091c621/budget.png) confirms zero pending reconciliation. The [invoice](evidence/hosted/QA2b72a091c621/invoice.png) shows PHP 255,000 collected and 95,000 outstanding. The [project](evidence/hosted/QA2b72a091c621/project.png) shows 200,000 direct costs and 150,000 gross profit before overhead and taxes. Do not count these overlapping runs as 24 distinct acceptance cases. No additional migration is needed. Do not repeat the full workflow.

[Targeted SQL verification](../../scripts/staging-007-proof.sql) passed on [PostgreSQL 17.12 locally](evidence/finance/limits-007-local.txt). It exercises the actual transact RPC under authenticated database roles and rolls back temporary synthetic entries. Expenses 40.01 against 40, return 5.01 against 5 and expense 0.01 against zero failed with P1001. A two-line 100.01 conversion against 100 failed with P1002. Approval remained intact and the exact order converted. Partial release 40 against 90, expense 35 and return 5 closed correctly. Partial collection 40 plus 60 settled 100 after 60.01 was refused. Access segregation, stored attribution, return, resubmission, rejection and absence of persistent test rows were checked. A missing-trigger control in a disposable local cluster failed as expected. [Restored identity links, ledger and private fixture byte checks](evidence/recovery/fixture-restore.txt) passed. [Extended local proof](evidence/finance/limits-007-extended.txt) also split the release into 15 and 25, refused a cumulative 90.01 against 90, refused a 90.01 order against partial approval of 90 on a 100 request and accepted 89.99. These are isolated results. Managed recovery, provider delivery, scheduling and production sign-offs remain separate.

## Superseded release checkpoints


## Current decision • 23 December 2026

**NOT READY FOR CLIENT UAT.** No design freeze. The application at `8f5e4c28881dc6a69b3f1563cdcc824e48c21596` passed local regressions. GitHub reported [Vercel success for 682fa48](https://vercel.com/gengineerings-projects/fwdp-crymton-operations/7TBgfGKRGQZ28G3eeH3x9NKmEBaa). This report is a documentation successor. Verify the actual latest feature SHA against the alias before sign-in. Do not use the historical SHA for a new report.

1. Follow [Mac read-only regression](MAC_PLAYWRIGHT.md) using the original six sessions in separate windows. Return only the inspected ZIP. The ten stages are unexecuted on the new hosted revision.
2. Follow [finance and security follow-up](MAC_HOSTED_QA.md). Run read-only checks before requesting separate approval for 202612010007. Hosted history reported through 006. Two high financial integrity fixes remain unverified on staging. Hold hosted writes and UAT until approved, applied and verified.
3. Complete the targeted synthetic guard checks, Auth edge cases, authenticated access verification, stored audit attribution and final visual review. Reconcile results against the deployed revision before clearing or freezing. Preserve old runs, never replay ambiguous postings and leave business mail disabled.

### Evidence reconciliation

The original plan had 35 passes, zero failures and six blocked groups. Preserve those historical counts. [QA50ae9ac5da98](evidence/hosted/QA50ae9ac5da98/results.json) has **14 passed, zero failed, zero blocked** at operator-confirmed revision 50f33ca6a00900ac26fcc76058b174ac4b8c42ae. All seven files passed checksum verification. Reviewed the three cropped summaries, machine results, financial data and manual list. macOS 13 used installed Chrome. The invitation was manually initiated, then activation was verified on resume. Sessions, code entry and approval involved a human. The archive has no independent proof of mailbox delivery timing, raw API decisions or Vercel configuration. Its ready flag is false. Do not sum overlapping runs.

| Group | Baseline evidence | Current gap |
|---|---|---|
| QA-35 | Dashboard, health, operator source confirmation | Renew private session on latest Preview and confirm scope |
| QA-36 | Activation, recovery, logout and role lifecycle | Expired/reused code, old password refusal, refresh and MFA if enabled |
| QA-37 | Six roles, protected routes, grants and revocation, private receipt bytes and buyer denial, audit visibility | Updated hosted regression, authenticated API and stored audit comparison |
| QA-38 | Purchase conversion, partial settlement, release, closed liquidation, competing collection, duplicate rejection, Excel and CSV | Guard installation and targeted negative writes, print and remaining boundary checks |
| QA-39 | Inbox persisted read state | Updated inbox, schedule verification. Real business delivery deferred |
| QA-40 | No managed restore evidence | Separate production exercise and sign-offs |

### Refined implementation

[Browser](evidence/regression/isolated.txt) 17/17. [Database](evidence/security/database.txt) 14 subtests plus parent passed. [Two live local PostgreSQL sessions](evidence/finance/locks.txt) verified payment and liquidation locking. [Build and demo results](evidence/regression/build.txt) include 11 full and 12 Phase 1 passes, three default passes and 14 fixture-only skips, lint, types and builds. [Audit](evidence/security/audit.txt) found zero known feature dependency vulnerabilities. GitHub separately reported six default-branch alerts including one critical and four high. Review them with the main branch owner. [Loopback runner](evidence/regression/runner.txt) 14 full and ten read-only stages, simulated sign-ins on Node 22, plus [two reporter tests](evidence/regression/reporter.txt). No additional hosted credit. See [visual review](CRYMTON_UI_UX_Refinement_Report.md), [workbook verification](evidence/regression/workbooks.txt) and [defects](CRYMTON_Defect_Register.xlsx).

The reproduced financial failures at [six migrations](evidence/finance/before.txt) were a combined expense and return overdraw and an order exceeding its approved parent. A linked conversion at 3.48 rather than 3.45 also broke a downstream accounting assertion. The seventh migration rejects both conditions while the parent is locked. Tests verify unchanged approval, valid retry, partial release, concurrency and closure. These controls apply to new writes. They do not adjust old records. The isolated browser test now uses a matching approved order value, intentionally rejects a higher attempt first and retains PHP 120,000 of materials.

[Reconciliation](evidence/finance/reconciliation.json) derives PHP 200,000 costs from 120,000 materials + 60,000 subcontract + 20,000 expenses. Contract 350,000 less costs gives 150,000 before overhead and taxes. Billing 350,000 less 255,000 collected leaves 95,000. Of 25,000 requested, 22,000 approved and released less 20,000 spent and 2,000 returned leaves zero. No extra allocation, payment, advance or release cost. All 14 hosted baseline measures match. Refined isolated assertions passed. Refined hosted results remain pending.

Daily reminder deduplication, failed-attempt cooldown, retry cap and inbox access were exercised locally. No provider request was sent. [Isolated restore scope](evidence/recovery/README.md) covers synthetic metadata and balances only. Managed recovery, production monitoring and incident response, live delivery approval, separate production preparation, UAT acceptance and owner sign-offs are go-live gates. They do not substitute for staging data integrity and authorization.

## Historical checkpoints below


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
