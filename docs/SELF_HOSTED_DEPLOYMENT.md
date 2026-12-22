> Historical demo infrastructure only. Follow [Phase 1 Vercel deployment](DEPLOYMENT.md) for current releases.

# FWDP self-hosted deployment

The planned public address is `https://DEMO_HOST`. Cloudflare Tunnel will forward to the FWDP host's loopback listener on provisional port `8086`. Choose **one** runtime below. The demo uses browser-local storage and needs no database or application secrets.

## Prepare a release

Use a dedicated service account with read access to the private FWDP GitHub repository. Clone with FWDP's approved HTTPS credential helper or a read-only SSH deploy key. Keep credentials outside the checkout and use an approved commit or release tag.

```sh
git clone https://github.com/FWDP/fwdp-crymton-operations.git
cd fwdp-crymton-operations
git checkout --detach <approved-ref>
node --version
npm ci
npm run lint
npm run typecheck
npm run build
npx playwright install chromium
npm test
```

See [Server requirements](SERVER_REQUIREMENTS.md) for host and access assumptions.

## Docker Compose

```sh
docker compose config
docker compose up -d --build --wait
docker compose ps
curl -fsS http://127.0.0.1:8086/api/health
```

Compose publishes `127.0.0.1:8086` to port `8086` in the container so host-based `cloudflared` can connect. If Chen approves a different host port, set `CRYMTON_HOST_PORT` in the deployment shell or a server-side Compose environment file and match it in the Tunnel origin. The container continues listening on `8086`. Keep Docker Engine current, especially when relying on loopback port isolation.

The container uses Node.js 22, runs as a non-root user, and restarts after process exit unless stopped by an operator. Compose health reports unready instances. It does not restart a still-running process solely because a health probe fails.

### Update and rollback

Use unique image tags and retain the previous working image. Build a new image from an approved checkout before replacing the service.

```sh
export CRYMTON_IMAGE=crymton:<new-release-tag>
docker compose build
docker compose up -d --no-build --wait
curl -fsS http://127.0.0.1:8086/api/health
```

If validation fails, select the previous image using `CRYMTON_IMAGE=crymton:<previous-release-tag>` and rerun `docker compose up -d --no-build --wait`. Keep the Compose project name, loopback address and host port consistent. Short interruptions are possible on a single instance.

## Native Node.js or PM2

For a supervised foreground process, run this after the production build.

```sh
npm run start -- --hostname 127.0.0.1 --port 8086
```

Use `PORT` instead of the port flag if the supervisor sets it. For PM2, install an FWDP-approved version using the service account's Node.js 22 toolchain. Build first, then run:

```sh
pm2 start ecosystem.config.cjs
pm2 save
curl -fsS http://127.0.0.1:8086/api/health
```

To launch or restart on a different port, use `PORT=<port>` and update the Tunnel origin. PM2 restarts the process after exit. Have Chen install the service manager integration from `pm2 startup` under the intended service account for restart after host reboot, then run `pm2 save`.

For an update, prepare a separate release directory at the approved commit and finish install, build and tests there. Keep the previous release directory intact. Stop the old PM2 entry with `pm2 delete crymton`, start the new release's `ecosystem.config.cjs` with the approved port, check health and smoke-test it, then save the process list. Roll back by deleting the failed entry and starting the previous release's config on the same port. Run `pm2 save` after validating the restored service.

## Health and troubleshooting

- `GET /api/health` returns HTTP 200 and `{"status":"ok"}` with `Cache-Control: no-store` when Next.js can serve requests. Check it locally before checking through the approved hostname.
- If the origin is unreachable, inspect `ss -ltn`, `docker compose ps`, `docker compose logs --tail=100 crymton`, or `pm2 logs crymton --lines 100`. Confirm the service and Tunnel agree on the loopback port.
- If pages load with missing JavaScript or stale navigation, verify `/_next/static/` requests reach the same deployed build and remove broad Cloudflare cache rules on application HTML, RSC and API responses.
- If the demo looks reset after changing URLs, check that the browser uses the same HTTPS origin and profile. An origin change creates separate local storage. App deployment does not migrate browser records.
- Keep spreadsheets in private reference storage. Import only synthetic workbooks into the demo. The production image uses an allowlisted build context, and the repo's reference workbook stays outside publicly served assets.

## Handover for Chen

Confirm the provisional port and release ref, provision the read-only deploy identity, and choose Docker Compose or PM2. Verify loopback health before routing traffic. Then apply the hostname configuration through FWDP's existing Tunnel and DNS process. Confirm HTTPS, a deep link, browser persistence across reload, and synthetic Excel import/export. Keep the last working release and its rollback command available. [Cloudflare Tunnel setup](CLOUDFLARE_TUNNEL_SETUP.md)
