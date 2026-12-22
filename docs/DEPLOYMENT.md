# Phase 1 Vercel deployment

1. Preserve the live deployment and note its current Vercel deployment ID. Use the feature branch in an isolated Preview with a stable HTTPS origin and a separate development Supabase project. Follow [setup](ENVIRONMENT_SETUP.md). Run lint, type checks, database tests, isolated browser tests and a fresh build with Preview variables.
2. Check /api/health for process availability and separately sign in, verify role-based database reads and run [UAT](UAT_CHECKLIST.md). Keep email mocked and use only approved test inboxes. No production alias, DNS change or live data import at this stage.
3. Before production, establish encrypted backups for PostgreSQL and private Storage objects separately. Confirm retention, recovery point and recovery time with the owner. Verify Auth identities, policies, functions and object mappings in an isolated restoration. Disable outbound email while restoring. Save tested restore instructions and reconciliation evidence.
4. With explicit release approval, provision a separate Production database, apply reviewed migrations in order without staging seeds, provision approved administrators and configure Production variables independently. Set APP_URL and Auth URLs to the approved HTTPS origin. Rebuild and smoke-test before promoting. Only after domain approval attach crymton.fwdp.org in Vercel and verify TLS and redirects.
5. On failure freeze writes and scheduled jobs. Roll back to a compatible verified deployment or maintenance page. Avoid pointing a demo build at live workflows. Preserve incident evidence and recent transactions. Restore into a separate project if needed, reconcile post-backup transactions and switch bindings only after approval. Prefer forward corrective migrations.

## Historical demo infrastructure

# Deployment

The planned deployment is on FWDP infrastructure using Node.js 22 and the existing Cloudflare Tunnel. The approved release will run at `https://crymton.fwdp.org`, with provisional host origin `http://localhost:8086`.

- [Self-hosted deployment and handover](SELF_HOSTED_DEPLOYMENT.md)
- [Cloudflare Tunnel setup](CLOUDFLARE_TUNNEL_SETUP.md)
- [Server requirements](SERVER_REQUIREMENTS.md)

Use the production build and a supervised runtime. Verify `/api/health` at the host before routing the hostname. Application data and onboarding progress are scoped to the browser's HTTPS origin.

## Phase 1 release review

Phase 1 is the default build. For a native preview, use `npm ci`, `npm run build`, and `npm run start -- --hostname 127.0.0.1 --port 3000`, then open the local server from the same machine. This Codex instance currently lists SSH only and exposes no managed preview link.

For an approved FWDP release, build and start the default edition with the existing Compose or PM2 procedures. The health URL and provisional loopback port 8086 are unchanged. Verify the welcome, Phase 1 dashboard, PR-to-PO conversion, reports and `/api/health` in staging before replacing any live instance. Set `NEXT_PUBLIC_APP_EDITION=full` at build time to produce a full-edition release. No DNS or Tunnel change is needed to switch builds at an existing origin. [Edition configuration](EDITION_CONFIGURATION.md)
