# Staging acceptance

Record build, migration version, environment, tester, role, device, expected result, actual result and evidence per case. Use approved synthetic records only.

- [ ] Complete an invitation and a password reset with controlled noncorporate email. Check invalid and expired codes, logout, session refresh, missing profile, deactivation and reactivation.
- [ ] Test each role on assigned and unassigned projects through UI, direct URL, REST, RPC, notification links, private attachments and downloads. Verify revoked permissions take effect immediately on the next request.
- [ ] Rename a customer. Verify the project dropdown, reports, current relationships, issued snapshots and blocked archive. Edit project progress and confirm dates, duration and overdue handling.
- [ ] Enter two customer orders, two multi-line requests and two supplier batches. Reject one request, approve another, attempt duplicate conversion and mark delivery.
- [ ] Validate subcontractor contract, personnel allocation, issued and unbilled totals, partial payments, duplicate and concurrent payments, correction reasons and audit history.
- [ ] Submit two requests for the same employee. Return, revise, reject, approve an adjusted amount, attempt self-approval, release twice and try excess release. Attach a valid receipt, test a disallowed file, overspend, return unused cash and reconcile.
- [ ] Record down payment, progress and final bills. Compare partial and full payments, outstanding and overdue figures in Accounting, printed reports and Excel. Test status, dates, personnel, customer and supplier search.
- [ ] Test reminder deduplication, inbox read state, disabled email and provider outage in mock mode. Confirm future modules stay locked and private files return 404.
- [ ] On phone, tablet and desktop check keyboard focus, navigation, forms, walkthrough, empty and error states. Preview an approved small workbook, verify duplicate errors and cancel before writing.
- [ ] Restore backups into a separate environment and verify data, Auth links, storage permissions and balances. Obtain named business, security and recovery sign-off.
- [ ] Run the read-only Supabase preflight and verify that public signups are disabled. Verify that the acting administrator cannot demote or deactivate their own account.
- [ ] On the same project, open two sessions and post a site update. Confirm a stale revision fails. Verify the timeline, author, hold status and 100% completion rule. Check that assigned read-only personnel cannot post changes.
- [ ] Compare the dashboard tasks for each role against assigned records and check Help for role-specific steps. Check a provider failure leaves the inbox usable and does not report successful email.
