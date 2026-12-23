# Private security closeout • one session

Use only the existing QA50ae9ac5da98-Disposable Requesting Personnel identity. Financial enforcement, audit attribution, role assignments, private bytes and reports are complete. Do not rerun SQL or enter new transactions. If prior dated evidence already covers a check, supply its outcome and skip the duplicate attempt.

1. In Vercel confirm the protected feature Preview is Ready, APP_URL matches the alias, the project is gfxnotuborjctcgrbiua and business delivery is disabled. In that development project's Auth settings read the access-token lifetime in **seconds**. Do not change it. Use a private Mac with patched Chrome, Node 22.13+ and a clean feature checkout. Disable screen recording and debug logging.
2. In Terminal inside the clone run the block below. It stops on local changes or divergence. Compare the printed HEAD with the Vercel deployment. Stop on a mismatch.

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
  printf 'Development access-token lifetime in seconds: '
  read -r ttl
  QA_BROWSER=chrome QA_JWT_SECONDS="$ttl" caffeinate -i npm run qa:hosted -- --security
)
```

3. Enter the first 12 characters of the verified SHA. In the new Chrome window complete Vercel SSO only. Leave the CRYMTON sign-in form visible. Return to Terminal and enter **yes**. Use the same window throughout. Never enter credentials or codes in Terminal or chat.
4. Fill each requested form privately. The runner clicks Sign in or Continue after **yes**. Do not click those buttons yourself. Use only the known previous password, an already-used code still within its original validity period, and a separate expired unused code of the correct type. Use **skip** for missing inputs, prior documented cases or rate-limit concerns. Never guess, generate replacement codes, resend mail or change account security. A generic error establishes application refusal only. Verify corresponding rejection reasons privately in Auth logs. Exclude provider outages, cooldowns and unrelated errors.
5. Enter the current disposable credentials in Chrome and confirm in Terminal. The runner checks the exact account and role, mobile Menu keyboard operation and Accounting denial. It then waits the configured lifetime plus 65 seconds before reopening Dashboard. Leave Chrome, Terminal and the Mac awake. If policy requires reauthentication or MFA, record that outcome privately. Do not weaken policy. Continued access is a browser observation. Confirm the refresh event or policy-driven reauthentication in Auth logs. The runner signs out after a continued session and checks a fresh Dashboard request.
6. During the wait, review existing controlled Data API logs or the team's approved authenticated harness results. Confirm Purchasing lacked financial row access, direct record write access and collection RPC permission. The SQL proof already covered the database role and the hosted runner covered application restrictions. Direct authenticated HTTP is separate. A 200 alone cannot prove row filtering. If unavailable, record the gap. No copying tokens, headers or cookies, no new ledger writes.
7. Inspect the timestamped JSON under `.crymton-qa/security/<SHA>/`. Return only that sanitized JSON and a brief record of UTC, applicable MFA policy, Auth log outcomes and HTTP checks. INCOMPLETE, SKIPPED, PENDING or REAUTH_REQUIRED need review. Stop on unexpected access. Ctrl-C preserves completed results. For interrupted sessions, use a fresh run and skip documented negative checks. Never share account identifiers, raw logs or browser state.

No additional QA ZIP, financial workflow, physical printer test or full browser suite is requested. Provider delivery and managed recovery remain production exercises.
