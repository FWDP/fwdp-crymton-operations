// Read-only deployment preflight. Never log request URLs, tokens or response bodies.
const base = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
function check(ok, name) {
  console.log(ok ? 'PASS' : 'BLOCKED', name)
  if (!ok) process.exitCode = 1
}
check(Boolean(base), 'Supabase URL present')
check(Boolean(key), 'Publishable key present')
if (!base || !key) process.exit(1)
const origin = URL.canParse(base) && new URL(base)
if (
  !origin ||
  origin.protocol !== 'https:' ||
  ![origin.origin, origin.origin + '/'].includes(base)
) {
  check(false, 'Expected HTTPS Supabase origin')
  process.exit(1)
}
async function read(path) {
  try {
    const response = await fetch(new URL(path, origin), {
      headers: { apikey: key },
      signal: AbortSignal.timeout(15000),
      redirect: 'error',
    })
    const data = await response.json()
    return { status: response.status, data }
  } catch {
    return { status: 0, data: null }
  }
}
const auth = await read('/auth/v1/settings')
check(auth.status === 200, 'Auth settings reachable')
if (auth.status === 200) {
  check(auth.data?.disable_signup === true, 'Public signup disabled')
  check(auth.data?.external?.email === true, 'Email authentication enabled')
  check(
    auth.data?.external?.anonymous_users === false,
    'Anonymous sign-in disabled',
  )
}
for (const table of ['profiles', 'records', 'project_updates']) {
  const result = await read('/rest/v1/' + table + '?select=id&limit=0')
  const denied =
    [401, 403].includes(result.status) && result.data?.code === '42501'
  const detail =
    result.data?.code === 'PGRST205'
      ? 'table unavailable through Data API'
      : denied
        ? 'anonymous SELECT denied'
        : 'check API permissions and connectivity'
  check(denied, table + ' — ' + detail)
}
