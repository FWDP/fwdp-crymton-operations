# Internal Mac follow-up • protected Preview

Start with [the read-only regression](MAC_PLAYWRIGHT.md). Never disable Vercel protection. Use controlled employee sessions only. Leave business email disabled. Use the current feature deployment, never main.

## Development finance validation

The hosted run predates the two new database guards. **Hold actual application of 007 for separate approval.** The account owner can run these read-only checks from the clean clone. Sign in through the CLI privately. Never put tokens or database passwords in shell arguments.

```sh
export PGSSLMODE=require
unset SUPABASE_YES
npx --yes supabase@3.7.0 login
npx --yes supabase@3.7.0 migration list --remote=gfxnotuborjctcgrbiua
npx --yes supabase@3.7.0 db push --remote=gfxnotuborjctcgrbiua --dry-run --skip-vault
pbcopy < scripts/staging-finance-check.sql
```

In the SQL Editor of fwdp-crymton-operations-dev only, paste and run that SELECT. Before approval expect guard_installed false and three zero counts, six matching versions 202612010001–006 and only 202612010007_financial_limits.sql pending. No roles, seeds or Vault changes. Stop on any exception or unexpected result. Preserve all historical rows. Return the counts and version list without connection details.

Only after written authorization and an unchanged dry run would the operator use the same CLI push command without the dry-run flag, confirming only that single change. Never use SQL Editor to apply the migration. Afterwards verify seven matching versions, empty dry run, zero rows from scripts/staging-validation.sql, and guard_installed true plus three zero counts from scripts/staging-finance-check.sql.

### After guard verification only

Use new references from `printf 'QA-Limits-%s\n' "$(date -u +%Y%m%d%H%M%S)"` with distinct suffixes. Create a separate fictional project with its own customer via Administrator and assign the existing controlled Project, Purchasing, Accounting and Requesting accounts. Do not alter Orchid or Restricted. Use separate private Chrome profiles, one per role. Complete Vercel team login then CRYMTON login. These checks are manual, with no Terminal confirmation.

1. Project Staff submits a two-line request (2 × PHP 25 and 1 × PHP 50). Management approves PHP 100. Purchasing selects that request and a synthetic supplier. Raise the second line to PHP 51 and click Save record once. Expect an approved-limit alert, values retained, no order and the request still Approved on refresh. Correct to 50 and save once. Expect one PHP 100 order and one conversion. A higher amount needs a new approved request.
2. Requesting Personnel submits PHP 100. Management approves PHP 90. Accounting releases PHP 40. Requesting attempts PHP 41 expense, expects denial, corrects to 35 and saves once. Accounting attempts a return of 6, expects denial, corrects to 5 and saves once. Requester reconciles and Accounting closes. Expect zero unreconciled, 50 unreleased, 35 expense and no duplicate or rejected posting. Check history and admin audit attribution. If any invalid amount succeeds, stop, retain evidence and report. Never retry an ambiguous save before verifying the ledger and reference.
3. On this separate project, verify Management return for revision, resubmission and rejection. Issue one overdue test invoice with a past start and valid due date. Confirm overdue visibility, a partial payment, rejection above the remaining amount, then exact settlement and zero outstanding. Verify the closed Orchid figures in Accounting and Print preview without sending to a printer.
4. Record UTC, deployment ID, source SHA, role, action and sanitized expected/actual outcome. Keep these separate from the automated results. No real customers, email delivery, deletions or cleanup.

## Remaining human checks

Use the disposable Requesting Personnel profile only for Auth edge checks. Confirm signed-out protected routes show sign-in, reused and expired codes are refused, old password fails following recovery and the new password works. Use approved Auth inboxes only. Do not change project TTL. Leave the controlled session idle beyond its configured access-token lifetime, refresh and confirm expected refresh or policy-driven reauthentication. Check MFA only if enabled. Sign out and verify a fresh protected request. Do not share codes or session material.

Have the authorized development operator verify authenticated REST visibility and RPC denials with the existing test harness, compare stored audit actor and history and confirm the reminder schedule and absence of live delivery. Verify read-only grant checks in scripts/staging-validation.sql. If the harness is unavailable, record the gap. No service credentials in browsers. Provider delivery and full off-site restore are separate production gates.

## Historical full-run coverage matrix • do not replay

- **QA-35 Preview** Record UTC, source SHA, deployment ID, protected redirect, authenticated health and sign-in screen. Use DevTools Network to view status codes only. Check desktop, 820 and 390 pixel widths, navigation, forms, loading feedback, help and walkthrough.
- **QA-36 Auth** In /users invite a disposable controlled inbox as Requesting Personnel. At /confirm choose invitation and enter the code privately. Set a new password and sign out. Test invalid, reused and expired codes, then Send reset code and recovery at /confirm. Verify the old password fails and the new one works. Refresh after token expiry, sign out and reopen /users. Change role, disable and reactivate the disposable account. Confirm access changes on the next request and self-demotion is refused.
- **QA-37 Access** Create fictional customer, supplier and subcontractor, then two projects. Give scoped testers access only to the first. Use the role matrix in FWDP_Internal_QA_Report.md. Check /users and /settings only for Administrator, /accounting for finance roles, /purchase-requests for procurement roles and /budgets for authorized requesters or finance. Open copied unassigned project URLs in scoped profiles before grant, after grant and after revocation. Check valid and stale progress submissions from two tabs. Verify unauthorized actions leave records unchanged. Use the team's approved authenticated API harness for direct REST and RPC checks with synthetic sessions. Keep those checks blocked if unavailable.
- **QA-37 Files** Use a synthetic PDF made with TextEdit → Print → Save as PDF. Upload on a draft budget. Try a mismatched file and verify rejection. Compare the original and authorized download using `shasum -a 256` on both files. Open the same private application path as Purchasing and signed out. Expect denial and no bytes from the attachment. Check history and administrator audit attribution after every stage.
- **QA-38 Finance** Enter PHP 350,000 contract and customer PO. Project Staff submits a multiline request for PHP 120,000. Management approves. Purchasing converts once, retries conversion and marks delivery. Create a PHP 60,000 subcontract, allocate 30,000, issue 60,000 and pay 30,000. Request 25,000, attempt self-approval, then have Management approve 22,000. Release 22,000, post 20,000 expenses, reconcile and try closing before returning 2,000. Confirm closure fails until the return. Issue 350,000 customer billing. From two authorized Accounting sessions simultaneously submit 255,000 each with distinct references. Expect only one collection. Stop on unexpected duplicates. Compare Accounting, print, filtered Excel and CSV to the QA-Orchid sheet. Expect 95,000 outstanding, 200,000 direct costs and 150,000 gross profit. Test rejected and revised requests, partial releases, excess payments, overdue filters and full settlement on separate synthetic records.
- **QA-39 Notifications** Check inbox visibility, links, read state and duplicate reminders. Keep business mail disabled. Record controlled delivery as deferred until separately approved. Exercise provider failure only in isolation.
- **QA-40 Recovery** Obtain the authorized operator's separate restore drill evidence for an isolated target, including Auth links, attachment integrity, balances and recovery time. Do not reset or restore over development or production. Obtain named business, security and recovery sign-offs.

Record expected and actual outcomes per subcheck, role, device, UTC and redacted evidence. Keep incomplete groups blocked. Close each synthetic session and remove temporary Chrome profiles after evidence is secured. Never share passwords, OTPs, private links or session material.
