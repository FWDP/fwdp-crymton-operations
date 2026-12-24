# CRYMTON • Phase 1 authentication review

**24 December 2026 UTC · internal · Powered by FWDP**

[Runner file](558d15b.json) at 558d15ba06672526eb0ed5ce864dd044ad4e9616. Provider observations transcribed from the operator. No raw logs or session identifiers supplied. Original status strings preserved. Decisions use controlled inputs, timing and the provider response together.

| Check | Operator observations in UTC | Review |
|---|---|---|
| Current and former passwords | 00:41:23 HTTP 200, 00:41:49 HTTP 400 invalid credentials | Pass. A had previously worked before the verified change to B. This fresh check supersedes the historical uncertain input. |
| Recovery and replay | 00:45:36 HTTP 200 delivered, 00:50:37 HTTP 200 accepted, 00:51:53 HTTP 403 expired or invalid | Pass. Same code replayed 76 seconds after acceptance, 377 seconds after issuance, before any later issuance. |
| Unused expiry | Reported 00:55:00 HTTP 200 delivered, 02:05:41 HTTP 403 expired or invalid | Expired refusal observed. The provider times span 70m41s. The runner requested this message only after 00:58:42.221. Its receipt confirmation at 00:58:51.078 precedes the refusal checkpoint by 66m50.901s. Both exceed 3,600s. Retain the clock discrepancy and verify which issuance belongs to the test. |
| Session continuity | 01:59:58 refresh grant HTTP 200 | Pass for application access. Dashboard identity verified 02:00:05.081, 3,682.860s after timed login. The grant is temporally consistent. |
| Local sign-out | 02:00:06 HTTP 204 | Pass for local logout and protected-route denial by 02:00:08.303. |
| Later refresh | 02:05:54 refresh grant HTTP 200 | Unattributed, 348 seconds after logout and about 12 seconds after the last result. No evidence of successful access to a protected page after logout. |

The primary browser and expiry window were independent Playwright contexts. Only the primary completed CRYMTON login. The expiry window completed Vercel SSO, requested mail and submitted a rejected code. These actions do not establish a Supabase session in that window. The application signs out with local scope. Another signed-in session could refresh, but no session relationship is visible in this export. The report timestamp is the last saved event, not a browser-close timestamp.

Compare session attribution privately for the successful refresh grants and logout. A distinct session is compatible with local logout. The same session requires investigation before clearance. Absence of recorded identifiers cannot prove either. Verify the second issuance by its exact request time and lack of replacement. Do not rerun the lifecycle or share identifiers.

The final mode omits loginA, rotation, keyboard and restrictedRoute. Use the [earlier results](65b59c4.json) for those four passes. Retain [Purchasing](159b8a9.json), previously verified hosted workflows, migration 007, recovery and UI freeze evidence. Business mail, managed recovery and production release remain separate.

## Final disposition after operator clarification

The operator confirmed the second email was issued at 00:55:00 and the first process stopped at unusedMail INCOMPLETE. On restart, the operator authenticated again and selected use. The request helper returns without sending when use is selected. The 00:58:51.078 event is the receipt checkpoint, not another issuance. No replacement or intervening use. Expiry PASS after 4,241 seconds. The earlier timestamp question is resolved.

The operator confirmed session attribution is unavailable. The restart also means earlier sign-ins existed, but none can be assigned the additional refresh from these records. Local logout, HTTP 204 and fresh Dashboard denial satisfy the defined application logout test. The extra grant is neither proof of a failed logout nor proof of a different session. Do not claim all sessions were revoked. Track session attribution as a release follow-up. Before production establish private event correlation and verify session-scoped revocation in isolation. Escalate immediately and suspend UAT if evidence ties renewed access to the signed-out session.

QA-36 closed for protected synthetic testing. The earlier conservative hold is superseded following review of the actual local-scope acceptance criterion, the restart and confirmed input sequence.
