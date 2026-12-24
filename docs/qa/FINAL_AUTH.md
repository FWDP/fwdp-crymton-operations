# Internal final authentication session

## READY FOR CLIENT UAT — Internal QA Cleared and UI/UX Finalized.

[Controlling decision and release limits](UAT_CLEARANCE.md) • 24 December 2026. Restart and reuse resolved second issuance. Verified local logout, later grant unattributed. Protected synthetic UAT only. No further lifecycle run requested.

## Superseded history


## Purchasing disposition

The [operator record](evidence/security/159b8a9.json) covers the 159b8a9 runner. Only Materials was visible in the controlled pair. SQL confirmed both records in one project. Migration 002 requires assignment plus procurement for purchase orders and finance for invoices. The observed Purchasing profile had procurement and projects without finance or pay, consistent with migration 001. The contradictory update filter returned 403 / 42501 and SQL independently confirmed the missing UPDATE grant. Migration 003 checks projects, then maps collections to pay and rejects missing permission before project and transaction field validation. The reported P0001 is consistent with this order. The incomplete payload alone could not distinguish validation from role refusal. The role, SQL and HTTP observations together satisfy this scoped check. No valid financial write attempted. SDK local sign-out succeeded. Preserve the original 50f33ca partial assessment separately.

## One operator session

Use the clean protected feature checkout at the Ready Preview SHA and development gfxnotuborjctcgrbiua. Confirm business email off, current Auth logs visible, verified disposable A (former) and B (current), untouched 3600-second JWT and email OTP lifetimes, automatic clock and capacity for two controlled messages. No old code, password changes, HTTP reruns or database work. Stop if prerequisites differ.

```sh
(
 set -eu
 cd "$(git rev-parse --show-toplevel)"
 test -z "$(git status --porcelain)"
 b=feature/crymton-production-v1
 git fetch origin "refs/heads/$b:refs/remotes/origin/$b"
 git switch "$b"
 git merge --ff-only "origin/$b"
 test "$(git rev-parse HEAD)" = "$(git rev-parse "origin/$b")"
 git rev-parse HEAD
 printf 'Development minimum resend interval in seconds? '
 read -r cooldown
 QA_BROWSER=chrome QA_RECOVER=final QA_RESEND_SECONDS="$cooldown" caffeinate -i npm run qa:hosted -- --security
)
```

1. Verify the deployed SHA and enter its first 12 characters in Terminal. Complete Vercel SSO privately for each Chrome window. Type yes in Terminal after each requested form. Playwright clicks CRYMTON buttons. Use only QA50ae9ac5da98-Disposable.
2. Sign in with B to verify identity. After automatic sign-out enter exact former A once. Confirm a matching invalid-credentials refusal in current Auth logs.
3. Check the mailbox and leave Password empty. The yes prompt prepares the form. Only typing send-first approves the first message. Confirm receipt, enter the fresh code and immediately repeat it on request. Do not save a password. Verify successful /verify then rejection before TTL without intervening issuance. Record sanitized UTC and outcome now.
4. Complete the second Vercel SSO. Enter B in the primary window when prompted. Verify the mailbox in the expiry window and explicitly type send-second only to approve a separate unused code. Confirm receipt. Keep this code unused, no link clicks or replacements. The first code is already consumed and cannot establish unused expiry.
5. Keep both windows open, Mac awake and connected. One wait ends 3,665 seconds after the later of B login and second receipt. In a separate browser review Auth events while fresh. After the timer enter the second code only in the prompted window. The primary checks authenticated Dashboard access, logout and denial independently.
6. Record provider UTC, status and reason for each refusal, both issuances and first acceptance, refresh grant for the timed session and logout. Exclude throttling, typos, unrelated sessions, provider errors and replacement. Matching input history and timing are necessary where invalid and expired share a message. Preview POST status is not the Auth status. Preserve unresolved checks as inconclusive.
7. Return inspected security.json from .crymton-qa/final-auth/<SHA>/ plus sanitized outcomes only. Historical loginA and rotation are deliberately outside this mode. Never share raw logs, credentials, identifiers, codes or checkpoints. An unexpected acceptance requires investigation. If interrupted, rerun the same command on the same revision. Check logs before any retry or replacement. Completed refusals and expiry receipts persist. Loss of the live primary before continuity is proven requires a fresh timed session. No automatic clearance.
