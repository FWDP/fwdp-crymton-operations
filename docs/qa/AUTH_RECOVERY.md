# Security evidence recovery for 65b59c4

## READY FOR CLIENT UAT — Internal QA Cleared and UI/UX Finalized.

[Controlling decision and release limits](UAT_CLEARANCE.md) • 24 December 2026. Restart and reuse resolved second issuance. Verified local logout, later grant unattributed. Protected synthetic UAT only. No further lifecycle run requested.

## Superseded history


**Current decision • NOT READY** — [Purchasing evidence](evidence/security/159b8a9.json) reconciled. QA-37 scoped HTTP checks passed. Use [final authentication only](FINAL_AUTH.md) for QA-36. Supersedes the recovery procedures and gate assessments below.


Use the protected feature Preview and development gfxnotuborjctcgrbiua only. No business mail, new recovery, password change, database migrations or full suite. Keep the original local evidence. Do not rerun the previous command without a recovery mode.

## 1. Check evidence before repeating anything

The [snapshot](evidence/security/65b59c4.json) ends with second receipt at 16:25:51.521 UTC. The later Terminal image shows INCOMPLETE. In security.mjs the mark precedes Continue, response, navigation and alert validation. A click failure, timeout, interrupted network or unexpected UI response cannot be distinguished retrospectively. The runner closed both contexts in finally. The second context did not share the primary session. The elapsed wait establishes timing only.

In Terminal inside the old clone print only the later timestamp and status if available.

```sh
node -e 'const a=require("./.crymton-qa/lifecycle/65b59c40c98799945664a21e921c0ad62b145190/checkpoint.json"); console.log(a.results.expiredCode,a.times.expiredCode ? new Date(a.times.expiredCode).toISOString() : "no timestamp")'
```

Use the development SQL Editor to run [the SELECT](../../scripts/staging-auth-events.sql). Expect one profile, same_project and update_grant_absent true. Audit storage may be disabled or incomplete. A refresh count is a candidate only. In Logs Explorer choose 23 December 2026 16:15–18:00 UTC, extend for a later attempt, and run [the Auth filter](../../scripts/staging-auth-logs.txt). If metadata fields differ, inspect Auth logs privately by timestamp and path. Do not enable logging changes. Correlate the exact account, request and session privately. Exclude unrelated traffic, rate limits, bad inputs, outages and replacements.

- 16:18:52 UTC previous password refusal after rotation. Confirm exact former A and invalid credentials.
- 16:23:47 successful verification then 16:24:14 refusal of the same consumed code within TTL. Confirm no replacement.
- 16:24:36 successful B login. Look for the same session's successful refresh grant and authenticated Dashboard access after its original lifetime, without another sign-in. A bare /token event or elapsed time is insufficient. Reuse dated equivalent browser and refresh evidence if available. An earlier logout cannot establish logout of this session.
- At or after 17:26:56.521 check /verify against the later checkpoint time. Confirm second issuance, correct unused code, no replacement, actual expiry and provider refusal. An ambiguous OTP error alone is insufficient. If accepted, stop and investigate. If no logs remain, report missing evidence.

## 2. Update safely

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
 npm ci
)
```

## 3. Only if evidence is missing

Verify the Ready protected Preview SHA, development project, disabled business mail, unchanged 3600-second JWT and email OTP settings. Use Chrome, Node 22.13+ and automatic Mac time. Choose one command. Do not run all four.

```sh
QA_BROWSER=chrome QA_RECOVER=expiry caffeinate -i npm run qa:hosted -- --security
QA_BROWSER=chrome QA_RECOVER=session caffeinate -i npm run qa:hosted -- --security
QA_BROWSER=chrome QA_RECOVER=both caffeinate -i npm run qa:hosted -- --security
QA_BROWSER=chrome QA_RECOVER=logout caffeinate -i npm run qa:hosted -- --security
```

Expiry alone has no timed wait. Use the original second code only if still available and no acceptance or supersession occurred. Do not request another message. Session tests continuity and final logout. Both overlaps the expired submission with an independent session timer. Only session and both require a new 3,665-second live window when continuity lacks proof. If only logout is missing, logout immediately checks a fresh signed-in session and protected-route denial. This cannot revoke or prove termination of an earlier closed browser session.

Enter the verified SHA prefix in Terminal, complete Vercel SSO privately in each Chrome window, and type yes in Terminal. Fill the disposable email and current B in Chrome when prompted. On the expiry form enter the original second code. Do not click CRYMTON buttons. Return to Terminal and confirm each form. Keep Mac awake. The runner clicks and checks results. On interruption use the same mode and SHA. Separate recovery reports intentionally leave unrelated historical fields pending. Preserve the original snapshot alongside them. Verify the new UTC events privately.

## 4. Direct HTTP only if evidence is missing

First confirm same_project and update_grant_absent in step 1 and the reviewed schema. Use the controlled Purchasing Staff account assigned to the synthetic project. In a private Mac Terminal without debugging run:

```sh
node scripts/hosted/http-check.mjs
```

Use the hidden native Mac dialogs for the development publishable key, controlled Purchasing email and password. No service key, token extraction or persistence. The official SDK authenticates directly to the fixed development host. The test checks the active role and rights, visible Materials and hidden Invoice. It expects a permission denial on an impossible row filter and a refusal for a collections request missing required project, reference and amount. Neither can create or change a record under the reviewed schema. A generic refusal alone does not prove the reason. Cross-check with the role permissions, tested SQL guard order and provider evidence. The script signs out its own session.

Return only inspected sanitized JSON from .crymton-qa/recovery/<new SHA>/ and .crymton-qa/http/ plus sanitized event conclusions and UTC. Keep checkpoint files, secrets, raw provider logs and account identifiers private. No automatic UAT clearance.
