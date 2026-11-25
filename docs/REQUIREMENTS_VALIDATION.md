# Requirements validation

## User-provided requirements

The project briefs request a functioning CRYMTON operations demo and an integrated learning experience. No stakeholder acceptance record was available. The reference workbook informs the field mapping.

## Observed workbook fields

The supplied worksheet uses three header rows with merged groups. The groups cover client and project identifiers, progress billing and retention, subcontractor or supplier billing, monthly expenses and commission, and sales output with EWT, VAT, estimated profit, status, and completion date. The workbook contains two populated project rows and 27 merged ranges. The sample amounts and statuses are stored values. No formula cells were present. The app uses synthetic names and values.

## Proposed demo behavior

The app links transactions through project references. Receipts add warehouse stock and issuances recognize cost at captured standard unit cost. Project billing is separated from cash, retention, and physical completion. The consolidated tracker summarizes linked records by project, while the import preview maps selected project fields from an Excel worksheet.

## Decisions for client approval

Confirm the default retention and release policy, treatment of withholding and VAT in profitability, valuation of warehouse stock, cost recognition timing, project status and completion rules, and approval authorities. Validate reporting totals against representative client-approved examples.

## Future production

Identity and authorization, shared persistence, audit controls, backups, attachments, concurrency handling, financial precision policy, and an approved migration plan are production requirements.
