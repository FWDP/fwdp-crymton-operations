# Internal Mac procedure for protected hosted QA

## Verify the target before writing

Use macOS Terminal with Git, an authorized GitHub session and Chrome. The clone is a reference for expected behavior. All browser tests go to the hosted Preview. Do not run the fixture suite against staging.

```sh
branch=feature/crymton-production-v1
sha=eda115dea894790d0559ebb28ee6443806c99d0b
work=$(mktemp -d)
git clone --single-branch --branch "$branch" https://github.com/FWDP/fwdp-crymton-operations.git "$work/repo" &&
cd "$work/repo" &&
git status -sb &&
git rev-parse HEAD &&
git merge-base --is-ancestor "$sha" HEAD &&
git diff --name-only "$sha" HEAD
preview=https://fwdp-crymton-operations-git-featu-b5164b-gengineerings-projects.vercel.app
curl -sS -o /dev/null -w 'Preview HTTP %{http_code}\n' "$preview/"
open -a "Google Chrome" "$preview/"
```

1. Compare the deployment source SHA and Domains in Vercel with the branch and alias. [Reviewed deployment](https://vercel.com/gengineerings-projects/fwdp-crymton-operations/ARg4tig7hdLFW93qCMhjqrLYPLn3). For an evidence-only successor confirm the diff contains only docs/qa and record its actual SHA and deployment ID. Stop on unexpected code changes, production scope or an unverified database. Check the Preview variables listed in the staging report privately, including development project gfxnotuborjctcgrbiua and disabled business mail.
2. A 302 to Vercel is expected without a session. Complete authorized team SSO and MFA privately. If denied, request team access. Keep protection enabled. Visit /api/health and expect HTTP 200 with status ok. Return to / and confirm the CRYMTON sign-in screen. A health response alone cannot prove database access. Record failures by layer. Never copy cookies, tokens, login URLs, raw network traces or credentials into evidence.
3. In Chrome choose Profile → Add → Continue without an account. Create separate local profiles for each role and repeat authorized Vercel sign-in where required. Use only approved synthetic CRYMTON accounts. Use a unique run suffix on references. If real records appear, stop before recording or changing them.

## Run QA-35 through QA-40

- **QA-35 Preview** Record UTC, source SHA, deployment ID, protected redirect, authenticated health and sign-in screen. Use DevTools Network to view status codes only. Check desktop, 820 and 390 pixel widths, navigation, forms, loading feedback, help and walkthrough.
- **QA-36 Auth** In /users invite a disposable controlled inbox as Requesting Personnel. At /confirm choose invitation and enter the code privately. Set a new password and sign out. Test invalid, reused and expired codes, then Send reset code and recovery at /confirm. Verify the old password fails and the new one works. Refresh after token expiry, sign out and reopen /users. Change role, disable and reactivate the disposable account. Confirm access changes on the next request and self-demotion is refused.
- **QA-37 Access** Create fictional customer, supplier and subcontractor, then two projects. Give scoped testers access only to the first. Use the role matrix in FWDP_Internal_QA_Report.md. Check /users and /settings only for Administrator, /accounting for finance roles, /purchase-requests for procurement roles and /budgets for authorized requesters or finance. Open copied unassigned project URLs in scoped profiles before grant, after grant and after revocation. Check valid and stale progress submissions from two tabs. Verify unauthorized actions leave records unchanged. Use the team's approved authenticated API harness for direct REST and RPC checks with synthetic sessions. Keep those checks blocked if unavailable.
- **QA-37 Files** Use a synthetic PDF made with TextEdit → Print → Save as PDF. Upload on a draft budget. Try a mismatched file and verify rejection. Compare the original and authorized download using `shasum -a 256` on both files. Open the same private application path as Purchasing and signed out. Expect denial and no bytes from the attachment. Check history and administrator audit attribution after every stage.
- **QA-38 Finance** Enter PHP 350,000 contract and customer PO. Project Staff submits a multiline request for PHP 120,000. Management approves. Purchasing converts once, retries conversion and marks delivery. Create a PHP 60,000 subcontract, allocate 30,000, issue 60,000 and pay 30,000. Request 25,000, attempt self-approval, then have Management approve 22,000. Release 22,000, post 20,000 expenses, reconcile and try closing before returning 2,000. Confirm closure fails until the return. Issue 350,000 customer billing. From two authorized Accounting sessions simultaneously submit 255,000 each with distinct references. Expect only one collection. Stop on unexpected duplicates. Compare Accounting, print, filtered Excel and CSV to the QA-Orchid sheet. Expect 95,000 outstanding, 200,000 direct costs and 150,000 gross profit. Test rejected and revised requests, partial releases, excess payments, overdue filters and full settlement on separate synthetic records.
- **QA-39 Notifications** Check inbox visibility, links, read state and duplicate reminders. Keep business mail disabled. Record controlled delivery as deferred until separately approved. Exercise provider failure only in isolation.
- **QA-40 Recovery** Obtain the authorized operator's separate restore drill evidence for an isolated target, including Auth links, attachment integrity, balances and recovery time. Do not reset or restore over development or production. Obtain named business, security and recovery sign-offs.

Record expected and actual outcomes per subcheck, role, device, UTC and redacted evidence. Keep incomplete groups blocked. Close each synthetic session and remove temporary Chrome profiles after evidence is secured. Never share passwords, OTPs, private links or session material.
