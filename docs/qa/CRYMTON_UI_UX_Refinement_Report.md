# CRYMTON • Internal interface review

Verified all ten stages in the [hosted regression ZIP results](evidence/hosted/QA2b72a091c621/results.json) at 0d0a881. The three crops show readable financial figures. They do not establish physical print pagination or assistive technology behavior. Application source remains unchanged. Hosted financial enforcement passed. The [frozen interface](evidence/ui/freeze.json) at 9cf39a14c52ffe0125ff7071e8ff34196dd8c730 matches the tested application and hosted source. Reopen visual verification for affected components if these inputs change. Private security checks remain separate.

Application 8f5e4c2 compared with 50f33ca. The final comparison uses the existing verified evidence. The [isolated test](../../tests/live.spec.ts) used the actual Next application, local protocols, Chromium and fictional data. Server latency was introduced only for the loading capture. Screenshots show different workflow instants and generated fixture IDs. These are qualitative comparisons, not pixel equality tests.

| Employee task | Change | Before | After |
|---|---|---|---|
| accounting | Balances and work queue | [Before](evidence/ui/before/accounting.png) | [After](evidence/ui/after/accounting.png) |
| assignment | Grouped access controls | [Before](evidence/ui/before/assignment.png) | [After](evidence/ui/after/assignment.png) |
| attachment-error | Persistent upload error | [Before](evidence/ui/before/attachment-error.png) | [After](evidence/ui/after/attachment-error.png) |
| budget-approval | Single approval area and amount | [Before](evidence/ui/before/budget-approval.png) | [After](evidence/ui/after/budget-approval.png) |
| close-error | Recoverable inline validation | [Before](evidence/ui/before/close-error.png) | [After](evidence/ui/after/close-error.png) |
| creation | Responsive required fields | [Before](evidence/ui/before/creation.png) | [After](evidence/ui/after/creation.png) |
| dashboard-1280 | Role tasks, scoped balances, grouped navigation | [Before](evidence/ui/before/dashboard-1280.png) | [After](evidence/ui/after/dashboard-1280.png) |
| dashboard-1440 | Role tasks, scoped balances, grouped navigation | [Before](evidence/ui/before/dashboard-1440.png) | [After](evidence/ui/after/dashboard-1440.png) |
| dashboard-390 | Role tasks, scoped balances, grouped navigation | [Before](evidence/ui/before/dashboard-390.png) | [After](evidence/ui/after/dashboard-390.png) |
| dashboard-820 | Role tasks, scoped balances, grouped navigation | [Before](evidence/ui/before/dashboard-820.png) | [After](evidence/ui/after/dashboard-820.png) |
| denied | Generic access message without record disclosure | [Before](evidence/ui/before/denied.png) | [After](evidence/ui/after/denied.png) |
| detail-1440 | Readable ledger summary and private actor fallback | [Before](evidence/ui/before/detail-1440.png) | [After](evidence/ui/after/detail-1440.png) |
| detail-390 | Readable ledger summary and private actor fallback | [Before](evidence/ui/before/detail-390.png) | [After](evidence/ui/after/detail-390.png) |
| detail-820 | Readable ledger summary and private actor fallback | [Before](evidence/ui/before/detail-820.png) | [After](evidence/ui/after/detail-820.png) |
| listing | Active register and status labels | [Before](evidence/ui/before/listing.png) | [After](evidence/ui/after/listing.png) |
| loading | Busy indicator and disabled save | [Before](evidence/ui/before/loading.png) | [After](evidence/ui/after/loading.png) |
| login | Clear secondary reset action and pending state | [Before](evidence/ui/before/login.png) | [After](evidence/ui/after/login.png) |
| notifications | Inbox actions and accessible feedback | [Before](evidence/ui/before/notifications.png) | [After](evidence/ui/after/notifications.png) |
| purchase-approval | One comment field and styled decisions | [Before](evidence/ui/before/purchase-approval.png) | [After](evidence/ui/after/purchase-approval.png) |
| reports | Consistent labels and tabular figures | [Before](evidence/ui/before/reports.png) | [After](evidence/ui/after/reports.png) |
| success | Dismissible live message after editor closes | [Before](evidence/ui/before/success.png) | [After](evidence/ui/after/success.png) |
| users | Invitation labels and profile state | [Before](evidence/ui/before/users.png) | [After](evidence/ui/after/users.png) |

Additional responsive evidence includes [attachment-error-390](evidence/ui/after/attachment-error-390.png), [budget-approval-390](evidence/ui/after/budget-approval-390.png), [creation-390](evidence/ui/after/creation-390.png), [login-390](evidence/ui/after/login-390.png), [mobile-menu](evidence/ui/after/mobile-menu.png), [notifications-390](evidence/ui/after/notifications-390.png), [reports-390](evidence/ui/after/reports-390.png), [users-390](evidence/ui/after/users-390.png).

## Interaction and accessibility

Navigation uses native disclosure controls for permitted modules and opens the current group. Mobile Menu exposes its expanded state. One CRYMTON mark remains, with FWDP attribution in navigation. Feedback uses text and semantic color, with an indicator for pending actions, dismissible success, amber pending states and alerts for errors. Consequential corrections and access removal require confirmation. The financial summary uses the same project calculation as exports. Details show an authorized actor name or Workspace member. Files have a reference, ordinal and type because private storage names are generated.

[29 axe results](evidence/ui/after/accessibility.json) cover WCAG 2.0 and 2.1 A and AA tagged rules across representative views at 390, 820, 1280 and 1440 CSS pixels. No detected violations or document overflow. Wide tables scroll inside their own focusable region. The transient loading frame has a separate disabled-state assertion. Keyboard Menu activation, cancellation followed by confirmation, validation retention, private download denial, printed table content and Excel totals passed in [Chromium](evidence/regression/isolated.txt). Review of the initial captures exposed repeated comment fields and a summary-page creation button. Both were corrected before the final capture.

The local scans cannot establish full accessibility compliance, physical printer pagination or assistive technology behavior. Check actual Mac focus, announcements, browser zoom and print preview before sign-off. The data displayed is synthetic. An empty permissions fallback is intentional where RLS hides the actor profile.
