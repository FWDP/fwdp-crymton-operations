# Provisional permissions

| Role | Initial scope |
|---|---|
| Administrator | All projects, setup, accounts, assignments, archives, corrections |
| Management | All projects, reporting, purchasing and budget review |
| Project Staff | Assigned project progress, directories, purchase and budget requests |
| Purchasing Staff | Assigned procurement, suppliers, requests and supplier orders |
| Accounting Staff | Assigned billing, collections, payments, approved budgets, releases and returns |
| Requesting Personnel | Assigned projects and own budget activity |

Under User Management, expand a role to change capabilities. Keep projects for operational access. all_projects removes the assignment restriction. finance exposes contract values and financial registers. budgets gives reviewer visibility. budget grants personal request access. Pair request with procurement, bill/pay/release with finance, and submit with request or budget. Review, approve and reject are distinct. Directory creation for customers, project creation, archive, void and account management remain administrator-only. Keep a second authorized admin before deactivating an administrator.

Server actions verify the Auth identity and active profile. PostgreSQL enforces grants, RLS and operation checks for direct API calls. Deactivation cuts off operational records even with an existing token. It does not delete the Auth identity. Revoke sessions separately for offboarding. Export controls the built-in download and print tools. Any user who can read data can still copy it.

Administrators cannot change their own role or deactivate themselves. A second administrator must perform the change. Project Staff can record progress on assigned, open projects. Role-specific dashboard tasks use current record visibility and permissions. Approval prompts exclude the request owner.

Accounting Staff now have order_summary rather than procurement. This permits assigned supplier PO headers and order history only. It excludes the supplier directory, purchase requests, individual items and procurement writes. Assign procurement separately only after authorization. The default accounting role cannot approve requests.
