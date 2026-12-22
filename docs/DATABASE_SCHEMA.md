# PostgreSQL model

[Migration order and bootstrap](ENVIRONMENT_SETUP.md). One organization per database. Auth UUIDs anchor profiles and project_access. Roles contain capability arrays. Categories distinguish work classifications from services. Only nonfinancial classifications and role defaults are seeded.

Records share UUID, module enum, case-insensitive module reference, owner, dates and revision. Project, party and parent are self-referencing foreign keys. The transact function checks each linked module and project under lock. Examples include project → customer, supplier order → supplier and request, payment → issued billing, release → budget. Items normalize PR and PO lines. Contracts isolate project value from operational readers. Amounts use numeric(14,2) and totals round per line. History records decisions, actors and amounts. Audit captures before and after rows, including role changes. Operational rows have no direct authenticated write grant.

Updates require the current revision. Financial actions lock the project and parent and check accumulated balances. Duplicate references and second conversions fail. Bills freeze the issuer and counterparty on issue. Admins may void a payment with a reason and void an issued invoice only after payments have been voided. Use a new reference to replace a voided document. Never manually delete financial rows.

Notifications and delivery_attempts track inbox and worker state. Private evidence object paths start with a budget or expense UUID. The API checks file signatures, MIME type and size. Storage RLS checks ownership for writes and record visibility for reads. Confirm hosted storage behavior and add malware scanning before accepting untrusted documents. Direct Storage clients do not pass through the application's signature check.

## Migration 006

The append-only project_updates register records author, Manila-relevant timestamp, project revision, work stage, physical percentage and note. record_progress locks the project, verifies membership and edit rights, checks the supplied revision and records progress and history together. Completion requires 100% and a date between project start and today. Assigned readers can review history. Authenticated clients have no direct write grant. Profile changes cannot disable or demote the acting administrator. A second administrator must make these changes.
