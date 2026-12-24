# QA progress and recovery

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

### History • latest milestones at end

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

Branch `feature/crymton-production-v1` in FWDP/fwdp-crymton-operations. The final evidence commit adds only docs/qa. Resolve its full hash with `git log -1 --format=%H -- docs/qa/QA_PROGRESS_AND_RECOVERY.md`.

| Checkpoint | Work and evidence |
|---|---|
| fa270b5 | Clean starting tree and identical remote feature SHA. Preserved six migrations and prior access controls. |
| 9379436 | Fixed reporting, numeric cells, dependency choices, detail presentation and quantity precision. Added six-role browser flow, access denials, storage mock, inbox and concurrent payment coverage. Initial Excel text mismatch corrected and retested. |
| a7acf03 | Added invalid confirmation, missing profile, mobile duplicate feedback, focus, empty state and import cancellation coverage. Final isolated run passed 17 cases. Database runner passed 14 including its parent. PostgreSQL locking passed. Lint, types, builds and default smoke suite passed. |
| f306f78 | Initial evidence pushed to feature only. GitHub Vercel status succeeded. Push reported alerts on the separate default branch. |
| 8d60bc4 | Updated vulnerable lint dependencies and replaced SheetJS. Added CSV content verification and independent Excel readback. Feature npm audit returned zero findings. |
| Evidence | Internal reports, screenshots, sanitized logs and workbooks. Six hosted groups remain blocked or deferred. |

## Resume

1. Read the [report](FWDP_Internal_QA_Report.md) and [staging checks](CRYMTON_Staging_Validation_Report.md). Verify branch and tree with the commands below. Preserve uncommitted changes. Use the code SHA above in a separate worktree if a comparison is needed.
2. Resolve the Vercel SSO network and protected-session blocker. Retest hosted flows only with authorized fictional accounts. Record the actual deployment revision. Leave business delivery disabled and do not rerun hosted migrations.
3. Reproduce locally when a change requires regression. Use Node 24, installed project dependencies, Chromium and free loopback ports 3000 and 55431. Omit QA_EVIDENCE to preserve captured screenshots. The isolated run starts fresh in-memory data. The optional locking check requires PostgreSQL 17 initdb and pg_ctl on PATH and the pg driver on NODE_PATH. It uses a private temporary Unix socket and stops its local cluster on completion.
4. Update both workbooks and the gate after hosted verification. Keep client materials on hold pending approval. For a regression, compare against fa270b5 and prepare a reviewed feature-branch revert of the affected change. No hosted database rollback is needed for this checkpoint.

```sh
git status -sb
git log -6 --oneline
git ls-remote origin refs/heads/feature/crymton-production-v1
npm run lint
npm run typecheck
npm run test:db
PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm run test:isolated
node tests/concurrency.mjs
npm run build
PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm test
NODE_USE_ENV_PROXY=1 node scripts/check-supabase.mjs
```

## Mac automation checkpoint

Preserved local evidence commits b651fe7 and 9f033f7 above application checkpoint eda115d. Use [Mac Playwright setup](MAC_PLAYWRIGHT.md) for the protected Preview. Run `npm run qa:hosted` from the updated clone. The same command resumes the last run for that revision. Keep private progress on the Mac and return only the inspected evidence.zip.

A temporary loopback rehearsal of the new workflow on Linux with Node 22.24.0, Chromium, the local application and synthetic Auth, Storage and database fixtures exercised all 14 automated stages. Sign-in prompts were simulated. A resume rehearsal reran the two session gates and skipped completed business steps. The archive exclusion test passed, including a private marker, and the archive contained only four report files and three cropped images. Targeted lint and the normal production build passed. No native Mac or hosted authentication was performed. The hosted configuration is fixed to the protected alias and has no fixture mode.

Historical results remain 35 passed, 0 failed, 6 blocked, eight corrected findings. Check the new deployment source SHA in Vercel. QA-40, privileged checks and manual acceptance items stay pending regardless of automated exit status.

## Resumed QA closure • 512c1b0

Archived QA50ae9ac5da98 (50f33ca) with 14 passing hosted stages and 22 isolated before views. Invitation manually initiated. No retest credit for later revisions. Two new negative tests reproduced missing rejections on the original six migrations (expense above released balance and order above approved request). Keep hosted migrations unchanged pending authorization.

### Funding controls verified locally

202612010007 adds an insert guard under transact's existing parent locks. Database suite 14/14 including parent suite. PostgreSQL 17.12 two-session payment and expense/return races passed (evidence/finance/locks.txt). The initial over-limit order also caused an accounting assertion mismatch (3.48 vs 3.45), resolved with the guard. Hosted still 006. Next UI and Mac automation.

### Workspace refinement implementation

Financial commit ab17a42 preserved. Implemented contextual form feedback, pending authentication, grouped navigation, badges, scoped project totals, private document feedback and responsive layouts. Added negative UI flows, print and keyboard assertions, isolated axe scans and capture mode. Typecheck passed before test instrumentation. Regression pending.

### Targeted browser verification • 9e953da

First isolated run passed 16/17. New error assertion matched Next's route announcer too. Scoped to the form, then six-role lifecycle passed with all three limit rejections, original totals, 23 captures and 22 axe scans (no violations or viewport overflow). Full rerun follows final polish. New Mac read-only mode under isolated rehearsal.

### Runner and queue checkpoint

Node 22.24.0 Linux loopback with synthetic sign-ins passed full 14 stages and the separate 10-stage read-only path using the same records. Reporter isolation tests 2/2. No hosted coverage from these rehearsals. Confirmed reminder deduplication, simulated failed delivery cooldown and four-attempt cap plus admin audit/history write denial in passing database suite. Visual review found invalid summary-page creation control for administrators and repetitive approval fields. Corrected both and added mobile and cancel-confirm checks.

### Database closure • source 8f5e4c2 plus recovery test

15 passing database results including the parent suite. Restored fresh isolated PGlite from an in-memory snapshot and compared fixture identity links, private object metadata, audit count, ledger, financial guards and anonymous denial. Both PostgreSQL races passed again with the transaction-wrapped migration. Development anonymous reads denied and Auth settings passed. No live mail or privileged hosted changes. New read-only scripts/staging-finance-check.sql returns guard state and violation counts.

### Final UI regression • application 8f5e4c2

17/17 isolated browser tests passed. 22 matched pairs plus eight extra after views, including 390px workflows. 29 stable-state axe scans clean with zero document overflow. Inspected loading, success, mobile navigation and forms, approval, detail and dashboard captures. Lint and typecheck passed, npm audit zero. Keep interface freeze pending hosted gates. Historical evidence and source application remain separate.

### Release checkpoint before Preview push

Final 8f5e4c2 application passed both runner modes under Node 22 on loopback, default smoke (3 pass, 14 fixture-only skips), full demo 11/11, Phase 1 demo 12/12, build, lint and types. Mac instructions updated. Feature remote was 50f33ca, main 112227a, GitHub CodeQL only. No build migration hook found or new credential pattern hits. Using operator-confirmed Preview-only feature branch and disabled Supabase auto-deployment. Organization hooks remain independently unverified. Check exact pushed SHA and deployment status before any authentication.

### Deployment and evidence closure

682fa4865e12fc844b55abafb3ed758de9840e59 pushed to feature only. Main remained 112227a. GitHub Vercel success 7TBgfGKRGQZ28G3eeH3x9NKmEBaa, protected alias redirected to login. Updated both workbooks with separate current sheets and retained historical cells. Integrity, paths, counts and 14 zero-difference formulas verified. This documentation-only successor should be checked via GitHub status for HEAD. Next resume at the current decision above. No further local suite rerun needed absent changes. UAT and interface freeze still on hold.

### Post-007 resumption • 0d0a881

Operator confirmed QA2b72a091c621 at 0d0a881 (10/10 read-only), seven matching migrations, installed guard and zero overdrawn, excess approval or unbalanced closed counts. Only the earlier QA50ae9ac5da98 ZIP was available for inspection. No pending migration. Preserve the original records. Next verify exact P1001 and P1002 enforcement with temporary transactions.

### Enforcement and recovery verified locally

Ran scripts/staging-007-proof.sql with authenticated database roles inside a disposable PostgreSQL 17.12 cluster. Exact-limit success, one-cent overages, no partial conversion, stored attribution, submitted returns, resubmission, rejection and settlement passed. The isolated negative control detected a missing guard and both concurrency races passed. All 14 database subtests plus parent passed, including restored identity links, sidecar fixture byte hashes and restored owner versus Purchasing access. Targeted ESLint clean. No application or migration files changed. Hosted proof still requires authorized SQL Editor.

### Operator handoff • proof commit 3a346b8

Updated gate and defect sheets without replacing historical results. Both archives, evidence paths and 14 formula references checked. No pending 007 installation. Prior Vercel deployment B32NJJCA3yrmAqFzzSBeSpf6B1eq succeeded. Follow MAC_HOSTED_QA.md once, recording the new deployment SHA and explicit PASS row or failure phase. Confirm authenticated API denials and remaining session checks before signing off. No new application revision, migration or full-run replay required. Track this evidence-only successor via GitHub commit status.

### QA2b72a091c621 archive received

Verified the ZIP CRC, exact seven-entry list, revision, ten passing stages, matching HTML and JSON, manual checklist, all three screenshots and unchanged financial totals. Archive SHA-256 206de8005030d717d706c3a9304930f38ca3561f1a87550ca4b350597bfab953. Read-only coverage is complete for this run. The archive contains no hosted write test. No new invitation or six-session rerun needed.

### Extended boundary tests and evidence update

Archive committed at aafdbd8. The extended rollback script passed in the private native PostgreSQL cluster, including partial approval, discounted order, cumulative releases, both lock races and negative control. Both updated workbooks reopened, all evidence references resolved and 14 regression financial differences recomputed as zero. No application, schema, runner or UI changes from the verified SHA. Development sessions are unavailable here. Next step is the single private session in MAC_HOSTED_QA.md. Use the extended script, capture P1001 ×3 and P1002 ×2 and keep any unobserved checks pending. No more ZIP upload required.

### Hosted financial clearance • 9cf39a1

Two overlapping SQL Editor screenshots verified as one PASS row. Preserved the exact transcript, provenance and repository SQL digest in evidence/finance/hosted-007.json. D09 and D10 closed on development. Positive cases, three P1001 and two P1002 exceptions, stored attribution and rollback verified. Do not rerun 007, the financial fixtures or the six-role regression. Pending private Auth edge checks are separate.

### UI source freeze • 9cf39a14c52ffe0125ff7071e8ff34196dd8c730

Confirmed identical source to isolated 8f5e4c2 and hosted 0d0a881. Verified both hosted checksum lists, 52 PNGs and 29 stable scans. See evidence/ui/freeze.json. No redesign or repeat transaction regression needed. Reopen the affected review if UI source changes. Private security completion and client documentation remain on hold.

### Security automation handoff

New --security mode uses one private foreground context, explicit operator input confirmation and timestamped sanitized JSON. Local rehearsal passed (evidence/security/runner-rehearsal.txt). Workbook integrity, formula references and evidence paths verified. D09 and D10 closed in both workbooks. Application and database sources unchanged. Follow MAC_HOSTED_QA.md only. Do not repeat hosted transaction testing. Check Vercel status for feature HEAD and accept only the private outstanding outcomes before client release.

### Private run correction • 1a4eca3

Operator stopped at currentLogin and subsequently remembered the current password. Withdraw the prior password PASS because its input was uncertain. Both code checks skipped. No continuity conclusion. Preserve the old files separately. The new runner starts with current credentials, uses fresh controlled messages and leaves the password unchanged by default.

### Runner verification • current-password-first flow

Node 22.24.0 passed 5/5 hosted runner unit tests and targeted ESLint. Isolated Chromium rehearsals using local simulated Auth and shortened timing covered the optional change with a pause before saving, and the unchanged default with a stop before expired submission. Resuming reused the second message, repeated only necessary authentication and the live session wait, completed logout and sent no third message. Completed reruns produced no additional requests. These simulations do not demonstrate hosted expiry, token renewal or real password rejection. The workbook preserves all existing cell values except the QA-36 action and adds the attempt correction. No frozen application or schema changes since 9cf39a1. Resume on Mac using MAC_HOSTED_QA.md and return only the sanitized lifecycle report and private review conclusions. QA-36 and direct HTTP evidence remain open.

### 65b59c4 • interrupted private run

Preserved the [original upload](evidence/security/65b59c4.json). Snapshot ends 2026-12-23 16:25:51.521 UTC with expiredCode PENDING. Later Terminal screenshot shows INCOMPLETE, afterLifetime and logout PENDING. Prior password and replay are refusals awaiting provider review. Preserve verified login A, rotation, current login B, recovery acceptance, keyboard, route and second mail. The buffered OTP deadline was 17:26:56.521 UTC. The runner checkpoints before click, tests the primary context only after the expiry branch returns and closes both on error. No proof of provider receipt, renewal or final logout. No private provider log access in Cloud. Keep QA-36 and QA-37 partial.

### Targeted recovery tools

Seven runner tests and targeted ESLint passed. Synthetic PGlite audit data returned exactly one expected refresh candidate. The Logs Explorer filter, macOS dialogs, live HTTP probes and protected session remain unexecuted here. Review original event correlation before choosing recovery. No account, application, schema or financial changes. Separate results under .crymton-qa/recovery and .crymton-qa/http. No automatic clearance.

### 159b8a9 • Purchasing reconciled

Operator reports all five HTTP checks true, matching_profiles 1, same_project true and update_grant_absent true. QA-37 targeted HTTP evidence accepted with the reviewed grants, role and transact guard. No repeat. B authenticated, original second code withheld. Current Auth logs show /token 200 and /logout 204 around 00:26 and 00:30 UTC December 24. No historical provider attribution or post-lifetime conclusion. QA-36 remains partial.

### Final mode rehearsal

Eight hosted-runner unit tests passed, targeted ESLint clean. Isolated Chromium with synthetic Auth and shortened timers paused before first consent, resumed with exactly two simulated messages, no password changes, three refusals, Dashboard continuity and logout. Completed rerun issued no further messages. No live email sent. Await the Mac final-auth report and provider corroboration. Historical keyboard, route, A and rotation remain outside this mode.

### 558d15b • hosted authentication evidence received

Original JSON preserved. [UTC reconciliation](evidence/security/558d15b-review.md) confirms former-password and replay refusal, post-lifetime Dashboard and local logout. Review later refresh attribution and the second issuance timestamp privately before closing the gate. No application tests repeated.

Workbook, register and validation reports updated. Workbook ZIP integrity and reopening verified. The optional development SELECT returned UNKNOWN, SAME SESSION CANDIDATE and DISTINCT SESSION CANDIDATE correctly on synthetic inputs only. Await the private event relationship. Not a confirmed application defect.

### Final decision • client testing only

Operator confirmed restart, use of the already delivered second code and no replacement. Application-scoped logout verified. 02:05:54 remains unattributed and is recorded for release review. See UAT_CLEARANCE.md. Protected synthetic UAT cleared. Frozen source unchanged. No production actions. Client pack includes a 16-page illustrated manual, two-page illustrated quick start, 32 untouched UAT scenarios with five calculated balances, and one-page acceptance form. PDF page checks, DOCX opening, workbook formulas and archive checks completed. No client acceptance asserted.
