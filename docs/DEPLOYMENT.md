# Deployment

The planned deployment is on FWDP infrastructure using Node.js 22 and the existing Cloudflare Tunnel. The approved release will run at `https://crymton.fwdp.org`, with provisional host origin `http://localhost:8086`.

- [Self-hosted deployment and handover](SELF_HOSTED_DEPLOYMENT.md)
- [Cloudflare Tunnel setup](CLOUDFLARE_TUNNEL_SETUP.md)
- [Server requirements](SERVER_REQUIREMENTS.md)

Use the production build and a supervised runtime. Verify `/api/health` at the host before routing the hostname. Application data and onboarding progress are scoped to the browser's HTTPS origin.

## Phase 1 release review

Phase 1 is the default build. For a native preview, use `npm ci`, `npm run build`, and `npm run start -- --hostname 127.0.0.1 --port 3000`, then open the local server from the same machine. This Codex instance currently lists SSH only and exposes no managed preview link.

For an approved FWDP release, build and start the default edition with the existing Compose or PM2 procedures. The health URL and provisional loopback port 8086 are unchanged. Verify the welcome, Phase 1 dashboard, PR-to-PO conversion, reports and `/api/health` in staging before replacing any live instance. Set `NEXT_PUBLIC_APP_EDITION=full` at build time to produce a full-edition release. No DNS or Tunnel change is needed to switch builds at an existing origin. [Edition configuration](EDITION_CONFIGURATION.md)
