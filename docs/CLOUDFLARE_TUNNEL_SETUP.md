> Historical demo infrastructure only. Follow [Phase 1 Vercel deployment](DEPLOYMENT.md) for current releases.

# Cloudflare Tunnel setup

This is the planned configuration for Chen to apply after FWDP approves the release and port. No DNS or Tunnel changes are part of application preparation.

1. Run `cloudflared` on the same host as the application. Confirm `curl -fsS http://127.0.0.1:8086/api/health` returns `{"status":"ok"}`.
2. In the existing Tunnel's published application routes, map hostname `DEMO_HOST` to service `http://localhost:8086`. If the connector resolves localhost to IPv6 first, use `http://127.0.0.1:8086` to match the loopback listener. The port must match the approved host port.
3. For a locally managed Tunnel, insert the equivalent ingress entry before the existing catch-all. Preserve unrelated ingress rules.

```yaml
ingress:
  - hostname: DEMO_HOST
    service: http://127.0.0.1:8086
  # Preserve any other routes above the final fallback.
  - service: http_status:404
```

4. Confirm which provider is authoritative for `fwdp.org`. GoDaddy can remain the registrar while Cloudflare hosts authoritative DNS. If GoDaddy is still authoritative, confirm FWDP's Cloudflare zone or delegated setup supports proxying the hostname before editing records. Use the target provided by the existing Tunnel and the approved DNS workflow. Avoid creating conflicting records or changing nameservers as part of app rollout.
5. Use the hostname over HTTPS. Keep the app and its assets at the hostname root. Preserve the request path, query, and forwarded scheme. Avoid URL rewriting and broad caching of HTML, RSC or API responses. The Next.js hashed static assets carry their own cache headers.
6. After approval and routing, check the public `/api/health`, dashboard, `/projects/PRJ-101`, Help Center, and Demo Center. Save a synthetic import, reload to verify its persistence, and export a report. Use FWDP's audience access policy if the demo should be restricted. Application demo roles are browser-local.

A Cloudflare 502 commonly warrants checking the host listener and Tunnel service URL. Verify the connector logs and origin health before changing DNS. A TLS or hostname error warrants checking the published route, DNS authority, certificate coverage and edge settings. Never place a Tunnel token in Git, Docker build arguments, or browser code.
