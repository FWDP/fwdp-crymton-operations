# CRYMTON staging validation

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

### Current staging observations

- [Deployment evidence](evidence/hosted/preview-682fa48.txt) records the GitHub Vercel success and protected HTTPS redirects. A 302 to vercel.com, then 307 and login 200 establish protection and SSO connectivity only. No authenticated application or database error can be inferred.
- [Development read-only checks](evidence/security/hosted-anonymous.txt) confirmed the configured project URL matches gfxnotuborjctcgrbiua, public signup and anonymous login disabled, email authentication enabled and anonymous SELECT denied for profiles, records and project updates. This environment cannot attest to the private Preview variables. Verify them before opening the runner.
- Only CodeQL was listed. No repository workflow or package script applying migrations was found. The operator confirmed main-only production, feature Preview deployment, no repository webhooks and disabled automatic Supabase deployment and branching. Organization webhooks were not independently visible. No production, main, hosted schema, QA data or mail changes were requested by the validation commands.
- [Original hosted evidence](evidence/hosted/QA50ae9ac5da98/results.json) contains 14 passing stages including human-assisted activation. See the [current group assessment](FWDP_Internal_QA_Report.md). The updated workflow has no authenticated hosted results yet. Do not treat the prior successful development database validation as covering 007.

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

**Blocked for authenticated testing.** The reviewed baseline was fa270b5. The application changes are in 9379436 with additional tests in a7acf03 and dependency remediation in 8d60bc4.

## Verified from Cloud

- The configured HTTPS origin matches development project fwdp-crymton-operations-dev (gfxnotuborjctcgrbiua). The public Auth settings showed email enabled, signup disabled and anonymous authentication disabled.
- Anonymous zero-row select requests on profiles, records and project_updates each returned permission denied (42501). See [the sanitized probe](evidence/hosted.txt). This cannot establish how authenticated RLS behaves.
- GitHub reported Vercel success on fa270b5. The preview hostname came from the Vercel check. Two requests stopped at the Cloud CONNECT proxy with HTTP 403. There was no origin response. No attempt was made to bypass deployment protection.
- GitHub Actions listed CodeQL only. The branch contains no workflow, Vercel deployment configuration or migration automation. GitHub denied webhook inspection. The owner previously confirmed no repository webhooks, main-only production, preview-only feature branches, Supabase production deploy off and automatic branching disabled. Organization hooks remain unverified.

## Owner-reported baseline

All six migrations applied with zero validation findings, an activated administrator and successful Resend SMTP invitation delivery. Those are prior results. The Preview server administration key, access to user management and reset mail still require an end-to-end check. No hosted data, migrations, users, email settings or production configuration were changed by these tests.

## Resume securely

1. After Vercel SSO is reachable, open the [feature preview](https://fwdp-crymton-operations-git-featu-b5164b-gengineerings-projects.vercel.app/) in Cloud. Confirm the branch alias still points to the QA commit or its evidence-only successor. Keep Vercel protection enabled. Use an authorized browser session, completing SSO privately.
2. In Vercel Preview scope verify APP_URL matches the exact protected origin, NEXT_PUBLIC_SUPABASE_URL points to the development project, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is its public key and SUPABASE_SECRET_KEY is available only on the server. Keep EMAIL_MODE disabled. Check the Supabase Auth redirect allowlist includes the exact preview /confirm URL and invitation and recovery templates support code entry. Never put secrets, cookies or codes into QA records.
3. Use a controlled administrator and five synthetic role identities with approved noncorporate test inboxes. Use a separate disposable identity for invitation, expiry, reset, role change and disable/reactivate checks. Complete sensitive sign-in steps privately. Do not invite employees. Use the same synthetic project with a unique run suffix and a second unassigned project.
4. Repeat the role matrix in the internal report against the preview, including direct URLs, authenticated API denials, RPCs, cross-project document access and immediate revocation. Verify real file byte integrity, signed-out denial, session refresh, recovery, duplicate prevention and audit attribution.
5. Repeat QA-Orchid and compare underlying records, Accounting, print and Excel. Verify two-session locking, deadlines, overdue bills, duplicate reminders, failed provider handling in isolation, search and keyboard access. Collect only redacted evidence. Keep live business email tests pending separate approval.
6. Record the tested SHA and outcomes in the internal workbooks. Arrange isolated recovery validation and named sign-off. Reassess the UAT gate before any client handoff.
