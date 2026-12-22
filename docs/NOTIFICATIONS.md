# Notifications

Inbox entries are written with transactions. Recipients include the owner or linked requester and active administrator, management and accounting profiles. RLS rechecks document visibility on read. Email is opt-in under Notifications. Supabase handles authentication mail separately.

An authorized scheduler may call GET /api/notifications with an Authorization Bearer header containing a strong server-only CRON_SECRET. No schedule is deployed. A proposed ten-minute interval checks Manila-day reminders for deadlines within seven days, open reconciliation, overdue customer billing and unpaid subcontractor billing. The worker claims up to ten messages per invocation, rechecks recipient visibility and records mock attempts by default. Daily reminders have unique keys. Attempts retry after ten minutes up to four times within 23 hours. Resend idempotency keys use the notification ID. Sent indicates provider acceptance, not mailbox delivery.

After authorization, verify the sender domain in Resend, configure EMAIL_FROM and RESEND_API_KEY securely, and set EMAIL_MODE=live only for the approved environment. Keep separate test and production providers. Confirm recipient rules and frequency before enabling a scheduler. Mocked rows are never replayed as live mail.
