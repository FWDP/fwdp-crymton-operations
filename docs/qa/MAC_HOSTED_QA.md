# One private development session after 007

No new migration, invitation, full regression, financial replay or business email is required. Preserve the original QA accounts and records. Use a clean existing clone.

```sh
(
  set -eu
  cd "$(git rev-parse --show-toplevel)"
  test -z "$(git status --porcelain)"
  branch=feature/crymton-production-v1
  git fetch origin "refs/heads/$branch:refs/remotes/origin/$branch"
  git switch "$branch"
  git merge --ff-only "origin/$branch"
  test "$(git rev-parse HEAD)" = "$(git rev-parse "origin/$branch")"
  git diff --exit-code 0d0a881 HEAD -- app components lib public supabase proxy.ts next.config.ts package.json package-lock.json
  git rev-parse HEAD
  pbcopy < scripts/staging-007-proof.sql
)
```

## Browser windows

1. In Vercel confirm the protected branch alias is Ready at the printed SHA, Preview scope, APP_URL matches the alias, the development project is gfxnotuborjctcgrbiua and EMAIL_MODE is disabled. Keep protection on. In another private window open the Preview, complete team SSO and sign in using only the original disposable QA50ae9ac5da98-Disposable Requesting Personnel account. Record the start time. Leave this session open through the configured access token lifetime, then refresh and confirm normal session renewal or expected policy reauthentication. No TTL or MFA settings changes.
2. In the Supabase dashboard select **fwdp-crymton-operations-dev** and verify the reference again. Use an authorized SQL Editor session. Confirm no external write hooks or live mail integrations will fire. Paste the entire copied file into one new query. Inspect it and run once as the database operator. No Terminal response is needed. The file performs temporary writes under four simulated authenticated roles on the synthetic Orchid project, using new references. The inner transaction is deliberately unwound, and the outer transaction ends with ROLLBACK. Sequence numbers may advance. No profiles or original documents are edited. Do not run fragments. A short lock timeout protects other users. Stop on an unexpected target, missing controlled profiles, hooks or errors.
3. Save the sanitized PASS row or QA007 PASS notice. Expect three P1001 refusals and two P1002 refusals. Exact and discounted conversions should succeed. If your SQL Editor suppresses intermediate results, use a single authorized psql session with the whole file via `\i scripts/staging-007-proof.sql` from the repository root and ON_ERROR_STOP enabled. A generic success without a PASS result is insufficient. On failure roll back any open transaction and report only the phase and SQLSTATE. Do not remove guards, change policies or repair data to force a pass.
4. Use the same operator window to review existing authenticated Data API access logs for the controlled run and confirm audit attribution and reminder scheduling. The SQL check validates database role enforcement, not HTTP bearer handling. Use an approved authenticated staging API harness if available to check denied financial reads, direct writes and disallowed RPCs as Purchasing. Report only status and allowed/denied outcomes. Keep any unobserved checks pending.
5. Check the original disposable profile in a separate private Chrome window for old password refusal following recovery, consumed and expired code refusal, successful current sign-in and logout. Use only controlled historical test codes where available. Never paste credentials or codes in Terminal, SQL, logs or chat. If an expired or consumed code is unavailable, flag it rather than treating a random invalid code as equivalent. Record MFA behavior only if enabled. Check Menu focus, visible feedback and keyboard access. In an authorized Accounting window review the original Orchid print preview for PHP 200,000 costs, 150,000 profit and 95,000 receivable. Cancel printing and sign out of all windows.
6. Return the PASS row or redacted failure phase, UTC and brief manual outcomes. The QA2b72a091c621 archive has been verified. No repeat or upload is needed.


## Historical full-run coverage matrix • do not replay

- **QA-35 Preview** Record UTC, source SHA, deployment ID, protected redirect, authenticated health and sign-in screen. Use DevTools Network to view status codes only. Check desktop, 820 and 390 pixel widths, navigation, forms, loading feedback, help and walkthrough.
- **QA-36 Auth** In /users invite a disposable controlled inbox as Requesting Personnel. At /confirm choose invitation and enter the code privately. Set a new password and sign out. Test invalid, reused and expired codes, then Send reset code and recovery at /confirm. Verify the old password fails and the new one works. Refresh after token expiry, sign out and reopen /users. Change role, disable and reactivate the disposable account. Confirm access changes on the next request and self-demotion is refused.
- **QA-37 Access** Create fictional customer, supplier and subcontractor, then two projects. Give scoped testers access only to the first. Use the role matrix in FWDP_Internal_QA_Report.md. Check /users and /settings only for Administrator, /accounting for finance roles, /purchase-requests for procurement roles and /budgets for authorized requesters or finance. Open copied unassigned project URLs in scoped profiles before grant, after grant and after revocation. Check valid and stale progress submissions from two tabs. Verify unauthorized actions leave records unchanged. Use the team's approved authenticated API harness for direct REST and RPC checks with synthetic sessions. Keep those checks blocked if unavailable.
- **QA-37 Files** Use a synthetic PDF made with TextEdit → Print → Save as PDF. Upload on a draft budget. Try a mismatched file and verify rejection. Compare the original and authorized download using `shasum -a 256` on both files. Open the same private application path as Purchasing and signed out. Expect denial and no bytes from the attachment. Check history and administrator audit attribution after every stage.
- **QA-38 Finance** Enter PHP 350,000 contract and customer PO. Project Staff submits a multiline request for PHP 120,000. Management approves. Purchasing converts once, retries conversion and marks delivery. Create a PHP 60,000 subcontract, allocate 30,000, issue 60,000 and pay 30,000. Request 25,000, attempt self-approval, then have Management approve 22,000. Release 22,000, post 20,000 expenses, reconcile and try closing before returning 2,000. Confirm closure fails until the return. Issue 350,000 customer billing. From two authorized Accounting sessions simultaneously submit 255,000 each with distinct references. Expect only one collection. Stop on unexpected duplicates. Compare Accounting, print, filtered Excel and CSV to the QA-Orchid sheet. Expect 95,000 outstanding, 200,000 direct costs and 150,000 gross profit. Test rejected and revised requests, partial releases, excess payments, overdue filters and full settlement on separate synthetic records.
- **QA-39 Notifications** Check inbox visibility, links, read state and duplicate reminders. Keep business mail disabled. Record controlled delivery as deferred until separately approved. Exercise provider failure only in isolation.
- **QA-40 Recovery** Obtain the authorized operator's separate restore drill evidence for an isolated target, including Auth links, attachment integrity, balances and recovery time. Do not reset or restore over development or production. Obtain named business, security and recovery sign-offs.

Record expected and actual outcomes per subcheck, role, device, UTC and redacted evidence. Keep incomplete groups blocked. Close each synthetic session and remove temporary Chrome profiles after evidence is secured. Never share passwords, OTPs, private links or session material.
