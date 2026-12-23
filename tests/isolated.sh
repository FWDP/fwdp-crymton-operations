#!/bin/sh
set -eu
unset PLAYWRIGHT_BASE_URL CRYMTON_LOCAL_DEMO
export LOCAL_PROTOCOL_FIXTURE=1 APP_URL=http://127.0.0.1:3000 NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:55431 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=fixture
export SUPABASE_SECRET_KEY=fixture-admin EMAIL_MODE=disabled CRON_SECRET=''
node tests/staging.mjs &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
npm run build
kill -0 "$pid"
npm test
