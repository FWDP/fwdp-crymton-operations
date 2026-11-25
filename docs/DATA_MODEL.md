# Data model

| Record | Relationships and invariants |
| --- | --- |
| Project | Client directory reference. Physical progress is separately maintained. |
| Order | One project and supplier, with multiple line items. Received quantities cannot exceed ordered quantities. |
| Stock movement | Material and optional project/order reference. Receipts add stock, issuances subtract stock, returns reference the original issuance. |
| Bill | One project. Drafts do not contribute income. Issued bills retain withholding, payment, and retention release references. |
| Expense | One project. Can reference a subcontractor assignment or a vehicle. |
| Subcontractor assignment | Project and subcontractor references, with committed value and a balance derived from linked expenses. |
| Asset or vehicle | Optional project assignment. Maintenance records reference an asset or vehicle. |
| Activity | Records workspace changes by record ID, route, date, and action. |
| Learning | Tour and tutorial positions, completion, and article feedback. |

Available stock uses opening balance plus signed movements. Practice mode stores an independent copy of the seed and preserves the main dataset until the user exits practice. Data resets restore the deterministic seed. The original Excel workbook remains in the reference directory and is excluded from the app dataset.
