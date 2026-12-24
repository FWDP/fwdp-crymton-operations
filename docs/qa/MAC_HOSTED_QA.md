# Private security closeout on Mac

## READY FOR CLIENT UAT — Internal QA Cleared and UI/UX Finalized.

[Controlling decision and release limits](UAT_CLEARANCE.md) • 24 December 2026. Restart and reuse resolved second issuance. Verified local logout, later grant unattributed. Protected synthetic UAT only. No further lifecycle run requested.

## Superseded history


**Current decision • NOT READY** — [Purchasing evidence](evidence/security/159b8a9.json) reconciled. QA-37 scoped HTTP checks passed. Use [final authentication only](FINAL_AUTH.md) for QA-36. Supersedes the recovery procedures and gate assessments below.


**Latest private checkpoint • 65b59c4** — [Targeted recovery only](AUTH_RECOVERY.md). Current B login, rotation, code acceptance, keyboard, route denial and mail receipt verified. Prior and replay refusals require review. Expiry incomplete, continuity and final logout pending. QA-36 and QA-37 partial. Earlier instructions below are historical.


Use only QA50ae9ac5da98-Disposable (Requesting Personnel) and its authorized inbox. Preserve previous evidence. The historical previous-password PASS is inconclusive. No new employee, SQL, business email or financial replay is needed.

## Prepare once

Use a private Mac with Node 22.13+ and updated Google Chrome. Turn off screen sharing, recording and debug logging. Use automatic system time. From the existing clone run this block. Stop on any error.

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
  git diff --exit-code 9cf39a1 HEAD -- app components lib public supabase proxy.ts next.config.ts package.json package-lock.json
  git rev-parse HEAD
  npm ci
)
```

Confirm the [protected Preview](https://fwdp-crymton-operations-git-featu-b5164b-gengineerings-projects.vercel.app/) is Ready at that exact SHA, APP_URL matches, business delivery is disabled and Supabase is development gfxnotuborjctcgrbiua. Privately read the JWT access-token lifetime, email OTP expiration and minimum resend interval in seconds from development Auth settings. Keep settings unchanged. Confirm code-based recovery mail is configured and two messages fit current email limits. Stop if unsure.

## Start or resume

From the clone root run this block in one Terminal. Reuse the same revision and settings on resume. Never enter secrets in Terminal or chat.

```sh
(
  set -eu
  git rev-parse HEAD
  printf 'Access token seconds? '
  read -r jwt
  printf 'Email OTP seconds? '
  read -r otp
  printf 'Minimum resend seconds? '
  read -r cooldown
  QA_BROWSER=chrome QA_JWT_SECONDS="$jwt" QA_OTP_SECONDS="$otp" QA_RESEND_SECONDS="$cooldown" caffeinate -i npm run qa:hosted -- --security
)
```

1. **Terminal** — enter the first 12 characters of the verified deployment SHA. **Chrome** — complete Vercel SSO privately in each new window. Stop at CRYMTON Sign in. **Terminal** — type `yes`. For each subsequent form fill only prompted fields in Chrome, then return to Terminal and type `yes`. Playwright clicks all CRYMTON buttons. Do not press Return in forms.
2. Enter the verified disposable email and remembered current password A. Wait for the exact account and role check. If it fails, stop and check the account and Auth events. Only if access genuinely needs recovery, separately use Send reset code, enter the fresh code under Password reset, click Continue, save a new private password and sign out. Respect cooldowns. Restart with that known current password.
3. **Terminal** — press Enter or type `keep` to preserve A. The prior check stays inconclusive. Choose `known` only with a reliable record of the actual previous password, then fill that exact value once when prompted. Never guess. If no record exists and you expressly choose to establish a known prior, `rotate` authorizes one change. Store A privately, enter a distinct B of at least 12 characters and confirm. The runner saves B, signs out, verifies B and asks for the exact former A once. Use B thereafter. Never change back for testing.
4. Approve the first controlled recovery email with Password empty. Confirm receipt only after checking the inbox. Do not follow links. Enter that code once. Playwright verifies the session, leaves Save password untouched and signs out. Immediately enter the same code again before expiry. No resend between attempts.
5. Enter the current password as prompted. Playwright checks mobile keyboard navigation and Accounting denial. Complete Vercel SSO in the separate expiry window. Approve the second controlled message and confirm receipt. Leave the second code unused. Avoid any other authentication activity on this account. Leave both windows untouched and Mac awake during the overlapping waits.
6. After the expiry prompt enter the exact second code once. The runner checks the original session after its configured lifetime plus 65 seconds, signs out and checks fresh Dashboard denial. If MFA or reauthentication intervenes, stop and record policy and outcome. Never bypass controls.
7. During the wait privately check existing authorized Data API evidence for Purchasing financial row filtering, denied direct writes and denied collection RPC. A 200 response alone cannot prove filtering. Record unavailable evidence as open. Do not issue writes or copy tokens.
8. Match UTC events against private Auth logs. Verify exact inputs from the controlled source, first acceptance then refusal before expiry, second issuance without intervening use or replacement and refusal after expiry, prior-password validity history and rejection, successful current access, refresh or policy reauthentication and logout. Exclude typos, outages and throttling. Report unexplained refusals as inconclusive. A generic invalid/expired response alone cannot distinguish causes.

## Recovery and evidence

Type `stop` at a form prompt or interrupt with Ctrl-C. Keep the ignored .crymton-qa directory. Run the start block again. New contexts require fresh SSO and identity confirmation. An interrupted live session restarts its lifetime wait. A received unused message keeps its expiry checkpoint. Choose `use` only for the same confirmed unconsumed message, or `replace` only after checking provider events and cooldowns. If a change was interrupted, type `changed` only after confirming B was saved. Otherwise stop for review. Never retry an unexpected acceptance. Use `retry` only after checking an interrupted submission.

After completing the other stages, to revisit an unchanged password choice only, prefix the start block's QA_BROWSER line with `QA_REVISIT_PRIOR=1 `. To repeat an inconclusive first-code replay after completing expiry, prefix that line with `QA_REVISIT_REPLAY=1 ` and authorize one fresh message. Preserve a private copy of the prior report before any targeted retest.

```sh
open -R ".crymton-qa/lifecycle/$(git rev-parse HEAD)/security.json"
```

Inspect and return only security.json and sanitized conclusions with UTC and policy outcomes. No account identifiers, raw logs, screenshots, codes, passwords, keys, cookies or browser data. REFUSED_REVIEW_REQUIRED is an observation only. An inconclusive prior can cause exit 1 even when the other steps completed. No exit code grants UAT clearance.
