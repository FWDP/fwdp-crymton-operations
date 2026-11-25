# Deployment

The planned deployment is on FWDP infrastructure using Node.js 22 and the existing Cloudflare Tunnel. The approved release will run at `https://crymton.fwdp.org`, with provisional host origin `http://localhost:8086`.

- [Self-hosted deployment and handover](SELF_HOSTED_DEPLOYMENT.md)
- [Cloudflare Tunnel setup](CLOUDFLARE_TUNNEL_SETUP.md)
- [Server requirements](SERVER_REQUIREMENTS.md)

Use the production build and a supervised runtime. Verify `/api/health` at the host before routing the hostname. Application data and onboarding progress are scoped to the browser's HTTPS origin.
