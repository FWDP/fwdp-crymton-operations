# Phase 1 data management QA

## Root cause

On the prior Phase 1 branch, **Add customer** saved an entry under `data.clients` with an ID, then sent the user back to Customer Purchase Orders. The Phase 1 route registry did not expose `/clients`, so the shared record editor had no reachable customer detail page to reopen a saved company. The operating company was a separate gap. Its name was hard-coded in branding and the Settings page only offered reset controls. Neither failure required changing customer IDs or resetting existing browser data.

## Changes and verification

| Module | Verified behavior and record policy |
| --- | --- |
| Customers | Create, find, edit contact and company details, archive and restore. New selections exclude archived records. Existing project, PO, bill and payment links continue to resolve the same customer ID and show the current name. |
| Projects | Create and update against an existing customer ID, then archive or restore independently of related transactions. A customer change is blocked once billing is finalized. |
| Customer purchase orders | Create, link and update nonfinal records. Completed/cancelled records are read-only. An order with issued billing cannot be cancelled. |
| Purchase requests and supplier orders | Create, edit drafts, approve and convert requests once. Track supplier order status and retain cancelled records. Submitted requests and approved supplier POs cannot be rewritten via the draft editor. |
| Suppliers and subcontractors | Create and edit directory details, archive and restore while keeping linked orders and assignments. |
| Assignments and personnel allocations | Create, update, archive and restore. Apply date and allocation limits and keep historical records linked. |
| Customer and subcontractor billing and payments | Create and edit drafts, issue bills, record dated payments, and review balances. Issued bills cannot be rewritten, bills with payments cannot be cancelled, and duplicate payment references and overpayments are rejected. Posted payments are append-only in this demo. |
| User management and settings | Administrator can create, edit, archive and restore demo users and edit the operating company name, address, contact details and logo. Reset requires confirmation. |
| Search and reports | Live customer lookup by internal ID in linked records, dashboard lists, global search, filters, payment history, and reports. CSV round trip verified updated customer and balance. Excel report Company sheet verified operating-company metadata. |
| Historical documents | New issue events store company and counterparty contact text used at issue. Live links show the current name. The current logo is shared across previews. Legacy records without a snapshot use current values. |

Lint, type checking, and both production builds passed. The Phase 1 suite passed 11 tests and the full-edition regression suite passed 10 tests. Automated checks cover the linked lifecycle, refresh persistence, archive/restore, report downloads, mobile profile and reset, role guards, and edition isolation. A separate Chromium smoke walkthrough exercised customer creation, rename, and refresh at 1440 px and profile editing at 390 px. Captured views were visually inspected for layout and access to form controls. The browser checks used a local production server.

## Remaining limitations

Demo accounts, roles, records, snapshots, and settings remain browser-local. Resetting the main demo intentionally restores sample records and the default operating profile. Historical snapshots are captured from this release forward. The demo has no payment reversal or credit-note workflow, so recorded payments remain immutable. FWDP production deployment and live-domain acceptance are separate from local QA.
