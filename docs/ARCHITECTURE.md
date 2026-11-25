# Architecture

Next.js App Router renders the workspace shell and resolves routes. Pages are client-driven because the current dataset lives in the browser. The route handles bookmarks and direct navigation while Zustand rehydrates the persisted state.

- `lib/domain.ts` holds entities, financial selectors, and formatting.
- `lib/seed.ts` creates the same linked synthetic dataset on reset.
- `lib/repository.ts` exposes storage and transactional commands such as receive, issue, record payment, and advance tutorial.
- `lib/help.ts` and `lib/navigation.ts` define reusable help content and route metadata.
- `components/` holds the workspace, dashboard, record views, form editor, and learning experience. The UI uses Tailwind CSS, a shadcn-style Radix Slot button, Lucide, Recharts, TanStack Table, React Hook Form, and Zod.
- Spreadsheet export uses SheetJS. Excel import uses a dedicated workbook reader.

The repository API is the seam for a future server-backed implementation. Production would move authoritative validation and identity to the server and use database transactions for receiving, issuance, and payment. Current demo roles control the interface and demonstration actions in a browser.
