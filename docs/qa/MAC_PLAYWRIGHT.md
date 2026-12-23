# Mac hosted QA runner · internal use

QA2b72a091c621 passed 10/10 per verified ZIP. Do not repeat by default. Use [the remaining private checks](MAC_HOSTED_QA.md). The runner instructions below remain available for regressions.

Run from your existing Git checkout. This Playwright Library runner has its own headed Chromium configuration and reporter. It never starts a local server or imports the fixture. The only application origin is the [protected feature Preview](https://fwdp-crymton-operations-git-featu-b5164b-gengineerings-projects.vercel.app/). Authentication may redirect through Vercel and your identity provider. No automation bypass, database key or .env file is required.

## Completed run • read-only hosted regression

Use the original six controlled accounts and QA50ae9ac5da98 records. Do not start a new full run. These steps keep the old progress folder untouched. Quit any other QA run. Start inside your existing private clone. If the old Chrome workaround is your only local edit, inspect it with `git diff -- playwright.hosted.config.mjs` and preserve it with `git stash push -m "Local Chrome workaround" -- playwright.hosted.config.mjs`. Leave it stashed. If there are other edits, use a clean worktree or save them before updating. Never stash or commit private progress files.

```sh
(
  set -eu
  cd "$(git rev-parse --show-toplevel)"
  git remote get-url origin | grep -Eiq '^(https://github.com/|git@github.com:)FWDP/fwdp-crymton-operations(\.git)?$'
  test -z "$(git status --porcelain)" || { echo "Save local changes first"; exit 1; }
  branch=feature/crymton-production-v1
  git fetch origin "refs/heads/$branch:refs/remotes/origin/$branch"
  git switch "$branch"
  git merge --ff-only "origin/$branch"
  test "$(git rev-parse HEAD)" = "$(git rev-parse "origin/$branch")"
  git rev-parse HEAD
  node -e 'const [major,minor]=process.versions.node.split(".").map(Number); if(major!==22||minor<13)throw Error("Use current Node 22.13+ in the 22.x series")'
  npm ci
  QA_BROWSER=chrome npm run qa:hosted -- --preflight
)
```

On macOS 13 use the installed Google Chrome channel used in the original run. A successful blank-window launch confirms local compatibility only. Prefer a supported OS and patched browser. If Chrome cannot start, update the OS or use another authorized Mac. No downgrades or security bypasses. On compatible macOS 14+ hosts, `npx playwright install chromium` and `QA_BROWSER=chromium` select bundled Chromium.

Check the protected [Preview alias](https://fwdp-crymton-operations-git-featu-b5164b-gengineerings-projects.vercel.app/) in Vercel. Verify Ready, feature source SHA equal to HEAD, Preview APP_URL matching that origin, development project gfxnotuborjctcgrbiua, server-only admin key, correct public project key, and EMAIL_MODE disabled. Stop on a mismatch or real client records.

```sh
QA_BROWSER=chrome npm run qa:hosted -- --regression
```

Enter only the verified SHA's first 12 characters in Terminal. Each foreground window is separate. Complete Vercel team SSO privately, then use CRYMTON Sign in for the role requested in Terminal. The order is Administrator, Management, Project Staff, Purchasing Staff, Accounting Staff, Requesting Personnel. Leave Dashboard open in that window and enter yes in Terminal. The runner navigates and verifies automatically. Never type credentials into Terminal or chat. Type skip to block a checkpoint or Ctrl-C to stop. Restart with the same command and identities. The two access gates rerun and completed checks are preserved within the SHA. A new SHA gets a new regression folder. No invitation, role changes, record submission, payment replay, notification updates or approvals are needed.

The ten stages verify health, six roles, restricted and revoked projects, conversion and delivery, subcontract balance, receipt bytes and denial, closed budget history, single posted receipt, balances, screen and print content, exports and inbox visibility. This covers saved state only. Changed write controls require the separate [finance validation](MAC_HOSTED_QA.md) after database approval.

```sh
base=".crymton-qa/regression/$(git rev-parse HEAD)"
run=$(node -p "require('./$base/current.json').id")
folder="$PWD/$base/$run"
open "$folder/evidence/index.html"
open "$folder/evidence"
unzip -l "$folder/evidence.zip"
open -R "$folder/evidence.zip"
```

Inspect the ZIP privately. Return only the sanitized evidence.zip. Keep downloads, profile names, session data, progress and browser files private. No automatic trace, video or authentication capture. The SHA is operator-confirmed. A report always requires review.

## Separate full workflow • only for newly authorized runs

This historical procedure writes new synthetic transactions. Do not use it to resume the above regression. No code patch for Chrome is needed.

## Before authorizing the run

1. In Vercel → project → Deployments, open the latest **Preview** for feature/crymton-production-v1. Check the alias above, Ready status and source SHA. The SHA must match `git rev-parse HEAD`. Use the GitHub commit link if the UI abbreviates the SHA. Stop on any mismatch.
2. Privately verify the deployment uses development project gfxnotuborjctcgrbiua and the correct Preview APP_URL, server-only admin key, code-based Supabase Auth templates and EMAIL_MODE disabled. The script cannot read deployment secrets. Leave Vercel protection enabled. No operational email test is authorized.
3. Use a controlled administrator and five distinct active test users. The five non-admin display names must be unique and start with QA- followed by 1–50 ASCII letters, digits, underscores or hyphens. Use QA-Manager, QA-Site, QA-Buyer, QA-Finance and QA-Staff for Management, Project Staff, Purchasing Staff, Accounting Staff and Requesting Personnel respectively. If missing, invite them in /users during the preparation pause. Use only approved synthetic mailboxes. Complete activation privately in the appropriate role window. Have one **additional**, previously unused mailbox for the disposable identity. Stop if real data appears.
4. Expect real development writes. The runner creates a random QA prefix, a disposable account, scoped grants, two projects and related transactions. It changes only the disposable role and active status, removes the test site's grant and marks a synthetic inbox item read. It never deletes data. Do not run multiple copies concurrently.

## Start or resume

```sh
QA_BROWSER=chrome npm run qa:hosted
```

Enter only the first 12 characters of the verified deployment SHA at the first prompt. All remaining Terminal prompts accept **yes** or **skip**. Use Ctrl-C to stop. Never enter a password, email address, MFA response, invitation, recovery code or session information in Terminal or chat.

- Sign in through Vercel privately in each new browser context, then through CRYMTON as the requested identity. Leave the requested page open in that exact window. Return to Terminal and enter yes. If an identity provider disallows automated browsers, stop and use the protected manual procedure. Do not disable protection.
- For the disposable invitation, fill only its approved inbox in the prefilled form. The runner clicks invite after your confirmation. Enter invitation and recovery codes and choose passwords yourself. For recovery, enter the same disposable email on the sign-in form and leave Send reset code for the runner. A second login verifies the new password. Auth messages are real. Respect cooldowns.
- Approvals pause with the form open. Check the synthetic reference and amount before typing yes. Do not click approval or payment buttons yourself. The payment test submits two distinct PHP 255,000 entries against one PHP 350,000 invoice in parallel tabs of the Accounting context and expects exactly one to post. It then repeats the winning reference for PHP 1 to test uniqueness below the remaining balance.
- Skip leaves the relevant step blocked. Independent work continues when possible. The six role sessions are needed for the main workflow. Re-run the same command on the same revision with the same identities to resume. Sign-in and route gates run again. Passed business steps remain recorded. Failed stages check unique references and saved transitions before continuing. A nonzero exit means review the report or setup.
- An uncertain invitation is never automatically resent. Inspect Auth and /users for the run's Disposable identity. If interrupted during deactivation, verify it is active with Requesting Personnel again. If a payment was interrupted between submission and verification, inspect both ReceiptA and ReceiptB, ledger and audit before proceeding. A previous result cannot prove concurrency. Use a new run with a new disposable inbox only after reviewing partial writes. The same applies after a deployment revision change.

```sh
QA_BROWSER=chrome npm run qa:hosted -- --new
```

## Results and safe return

```sh
run=$(node -p 'require("./.crymton-qa/current.json").id')
folder="$PWD/.crymton-qa/$run"
open "$folder/evidence/index.html"
open "$folder/evidence"
unzip -l "$folder/evidence.zip"
open -R "$folder/evidence.zip"
```

Only return the inspected **evidence.zip**. No need to zip anything yourself. It contains the HTML report, results.json, financial.json, manual.txt and successful financial detail screenshots. Screenshots are cropped to numeric summaries from synthetic records. An incomplete run can have fewer images or empty financial results. RUNNING means interrupted or still executing. The Git revision is operator-confirmed, independent of the HTTP health check. Never share the parent directory, raw downloads, private progress, browser files, terminal logs or live authentication links.

No persistent auth state is requested. Chromium uses disposable contexts, with no tracing, video, HAR or authentication screenshots. Local progress contains display names and document paths, excluded by .gitignore. ZIP inclusion uses named files only. Screenshots can still contain unexpected overlays, so inspect before sharing.

## Limits and sign-off

Fourteen automated stages cover parts of QA-35 through QA-39. They are separate from the accepted historical count. The SQL-level role checks, actual lock timing, independent recovery drill and human sign-off cannot be inferred from UI success. QA-40 stays manual. See manual.txt and [the remaining Mac checks](MAC_HOSTED_QA.md). Do not repeat completed financial writes manually. Collect only redacted results for remaining checks. Never restore over development or production. A successful runner exit alone cannot authorize client UAT.
