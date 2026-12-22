> Historical demo infrastructure only. Follow [Phase 1 Vercel deployment](DEPLOYMENT.md) for current releases.

# Server requirements

| Component | Requirement |
| --- | --- |
| Host | Linux host supported by FWDP. Budget at least 2 vCPUs and 4 GB RAM for on-host builds and reserve disk for dependencies, release directories, and image rollback. |
| Runtime | Node.js 22.x. Docker uses the Debian slim Node.js 22 base image. Native deployment also needs npm and a service account. |
| Process manager | Current Docker Engine and Compose v2, or PM2 with host startup integration. |
| Origin | Loopback TCP port 8086 provisionally. Confirm with Chen before rollout. |
| Edge | Existing host-based Cloudflare Tunnel connector and approved DNS control for `DEMO_HOST`. |
| Network | Deployment host needs authorized access to GitHub and the npm registry for source builds. The Docker path also needs pull access to the Node base image registry. The connector needs Cloudflare network access. |
| Repository | Read-only deployment access to the private FWDP repository. Keep tokens and keys in approved credential storage. |
| Data | Synthetic defaults and browser-local records. No database, required app environment variables, or server-side file uploads. |

Choose a deployment path and reserve its loopback port. Access to Docker or service manager setup is normally limited to infrastructure administrators. Keep release artifacts and rollback tags accessible to the deployment service account.
