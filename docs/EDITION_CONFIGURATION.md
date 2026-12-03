# Application editions

The default build and development start use Phase 1. Pass `NEXT_PUBLIC_APP_EDITION=full` to build or develop the original full system. Supply the value when building because Next.js embeds public configuration in client assets.

```sh
npm ci
npm run build                           # Phase 1
NEXT_PUBLIC_APP_EDITION=full npm run build
NEXT_PUBLIC_APP_EDITION=full npm test   # Test the matching full build
```

A build replaces the previous edition's local `.next` output. Build independently for each deployment. Compose forwards the edition to the Docker build; PM2 starts the already-built application.

The server allowlist and Phase 1 navigation come from `lib/edition.ts`. Phase 1 has dedicated synthetic data, workflows, permissions, reports, and learning content. The browser key `fwdp-crymton-phase1-v1` is separate from full-system key `fwdp-crymton-v1`. Learning, the active dataset, and preferences are separate fields in the Phase 1 namespace. Demo and learning reset never write the full-edition key. Practice mode saves and restores the Phase 1 main dataset and learning progress.

Edition configuration limits demo scope. Production authentication, authorization, and shared persistence need their own implementation.
