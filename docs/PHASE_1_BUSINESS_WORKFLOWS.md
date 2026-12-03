# Phase 1 business workflows

- **Customer order to project.** Register the customer PO and either link an existing project for that customer or create a linked project from the order. Multiple customer orders can reference one project. Project contract value and customer PO value are tracked independently.
- **Purchase request to supplier order.** Draft a request with one or more item or service lines. Submit it, approve it with Management or Administrator, and convert it once. Confirm supplier and pricing. Mark the supplier order approved, ordered, delivered and complete.
- **Subcontractor assignment and billing.** Assign a subcontractor to a project, set its budget and record individual personnel allocations. The pending allocation amount equals budget less personnel allocations. Issue subcontractor bills and record their payments. Outstanding is issued billing less payments. Unbilled budget is separate.
- **Customer billing and collection.** Issue a down payment, progress or final bill against available contract value, optionally linked to a customer PO. Record payment dates and references. Cash collection and physical completion remain independent.
- **Reporting.** Review project schedules and purchasing and payment queues in Dashboard. Filter management reports by applicable project, customer, date and status, then export or print.

Approval and billing limits are demo assumptions. Confirm these rules with the client before specifying a production implementation.

Planned duration uses the difference between start and target dates in calendar days. Elapsed days are measured to actual completion, or to the target date for closed projects with no actual date. Open projects use today's Manila date. Remaining and overdue days are zero for closed projects.
