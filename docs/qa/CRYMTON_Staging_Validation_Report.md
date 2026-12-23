# CRYMTON staging validation

**Blocked for authenticated testing.** The reviewed baseline was fa270b5. The application changes are in 9379436 with additional tests in a7acf03 and dependency remediation in 8d60bc4.

## Verified from Cloud

- The configured HTTPS origin matches development project fwdp-crymton-operations-dev (gfxnotuborjctcgrbiua). The public Auth settings showed email enabled, signup disabled and anonymous authentication disabled.
- Anonymous zero-row select requests on profiles, records and project_updates each returned permission denied (42501). See [the sanitized probe](evidence/hosted.txt). This cannot establish how authenticated RLS behaves.
- GitHub reported Vercel success on fa270b5. The preview hostname came from the Vercel check. Two requests stopped at the Cloud CONNECT proxy with HTTP 403. There was no origin response. No attempt was made to bypass deployment protection.
- GitHub Actions listed CodeQL only. The branch contains no workflow, Vercel deployment configuration or migration automation. GitHub denied webhook inspection. The owner previously confirmed no repository webhooks, main-only production, preview-only feature branches, Supabase production deploy off and automatic branching disabled. Organization hooks remain unverified.

## Owner-reported baseline

All six migrations applied with zero validation findings, an activated administrator and successful Resend SMTP invitation delivery. Those are prior results. The Preview server administration key, access to user management and reset mail still require an end-to-end check. No hosted data, migrations, users, email settings or production configuration were changed by these tests.

## Resume securely

1. Allow HTTPS on port 443 to the [feature preview](https://fwdp-crymton-operations-git-featu-b5164b-gengineerings-projects.vercel.app/) in Cloud. Confirm the branch alias still points to the QA commit or its evidence-only successor. Keep Vercel protection enabled. Use an authorized browser session, completing SSO privately.
2. In Vercel Preview scope verify APP_URL matches the exact protected origin, NEXT_PUBLIC_SUPABASE_URL points to the development project, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is its public key and SUPABASE_SECRET_KEY is available only on the server. Keep EMAIL_MODE disabled. Check the Supabase Auth redirect allowlist includes the exact preview /confirm URL and invitation and recovery templates support code entry. Never put secrets, cookies or codes into QA records.
3. Use a controlled administrator and five synthetic role identities with approved noncorporate test inboxes. Use a separate disposable identity for invitation, expiry, reset, role change and disable/reactivate checks. Complete sensitive sign-in steps privately. Do not invite employees. Use the same synthetic project with a unique run suffix and a second unassigned project.
4. Repeat the role matrix in the internal report against the preview, including direct URLs, authenticated API denials, RPCs, cross-project document access and immediate revocation. Verify real file byte integrity, signed-out denial, session refresh, recovery, duplicate prevention and audit attribution.
5. Repeat QA-Orchid and compare underlying records, Accounting, print and Excel. Verify two-session locking, deadlines, overdue bills, duplicate reminders, failed provider handling in isolation, search and keyboard access. Collect only redacted evidence. Keep live business email tests pending separate approval.
6. Record the tested SHA and outcomes in the internal workbooks. Arrange isolated recovery validation and named sign-off. Reassess the UAT gate before any client handoff.
