import { createClient } from '@supabase/supabase-js'
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { save } from './report.mjs'

export function evaluate(rights, rows, patch, rpc) {
  const evidence = {
    rolePolicy:
      Array.isArray(rights) &&
      rights.includes('procurement') &&
      rights.includes('projects') &&
      !rights.includes('finance') &&
      !rights.includes('pay'),
    filtered:
      rows?.length === 1 &&
      rows[0].reference === 'QA50ae9ac5da98-Materials' &&
      rows[0].kind === 'purchase-orders',
    updateDenied: patch.status === 403 && patch.error?.code === '42501',
    collectionRefusal:
      rpc.status === 400 &&
      rpc.error?.code === 'P0001' &&
      rpc.error.message ===
        'Action unavailable. Check access, status, references and amounts.',
  }
  return evidence
}
function dialog(label) {
  return execFileSync(
    '/usr/bin/osascript',
    [
      '-e',
      'text returned of (display dialog "' +
        label +
        '" default answer "" with hidden answer buttons {"Cancel","OK"} default button "OK")',
    ],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
  ).replace(/\n$/, '')
}
async function main() {
  if (
    process.platform !== 'darwin' ||
    !process.stdin.isTTY ||
    process.env.NODE_DEBUG ||
    process.env.DEBUG ||
    process.env.NODE_TLS_REJECT_UNAUTHORIZED === '0'
  )
    throw Error()
  process.umask(0o077)
  const git = (...args) =>
    execFileSync('git', args, { encoding: 'utf8' }).trim()
  const revision = git('rev-parse', 'HEAD')
  if (
    git('branch', '--show-current') !== 'feature/crymton-production-v1' ||
    git('status', '--porcelain') ||
    revision !== git('rev-parse', 'origin/feature/crymton-production-v1')
  )
    throw Error()
  const key = dialog('Development project publishable key only').trim()
  if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) throw Error()
  const client = createClient('https://gfxnotuborjctcgrbiua.supabase.co', key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: (url, options) => fetch(url, { ...options, redirect: 'error' }),
    },
  })
  const login = await client.auth.signInWithPassword({
    email: dialog('Controlled Purchasing Staff QA email').trim(),
    password: dialog('Controlled Purchasing Staff QA password'),
  })
  if (login.error || !login.data.session) throw Error()
  const report = {
    revision,
    utc: new Date().toISOString(),
    result: 'INCOMPLETE',
    logout: false,
  }
  try {
    const { data: profile } = await client
      .from('profiles')
      .select('role,active')
      .eq('id', login.data.user.id)
      .single()
    if (!profile?.active || profile.role !== 'Purchasing Staff') throw Error()
    const { data: role } = await client
      .from('roles')
      .select('rights')
      .eq('name', profile.role)
      .single()
    const { data: rows } = await client
      .from('records')
      .select('kind,reference')
      .in('reference', ['QA50ae9ac5da98-Materials', 'QA50ae9ac5da98-Invoice'])
    if (!rows || !role) throw Error()
    // Contradictory predicates cannot select a row. The RPC lacks every required
    // transaction field except kind. A generic refusal needs policy corroboration.
    const nil = '00000000-0000-0000-0000-000000000000'
    const patch = await client
      .from('records')
      .update({ notes: null })
      .eq('id', nil)
      .neq('id', nil)
    const rpc = await client.rpc('transact', {
      action: 'create',
      data: { kind: 'collections' },
    })
    report.checks = evaluate(role.rights, rows, patch, rpc)
    report.result = Object.values(report.checks).every(Boolean)
      ? 'REVIEW_WITH_SQL_AND_ROLE_EVIDENCE'
      : 'REVIEW_REQUIRED'
  } finally {
    report.logout = !(await client.auth.signOut({ scope: 'local' })).error
    mkdirSync('.crymton-qa/http', { recursive: true, mode: 0o700 })
    const file = '.crymton-qa/http/' + Date.now() + '.json'
    save(file, report)
    console.log(file, report)
    if (
      !report.logout ||
      !report.checks ||
      !Object.values(report.checks).every(Boolean)
    )
      process.exitCode = 1
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main().catch(() => {
    console.error(
      'Check stopped. Review project, session and permissions privately.',
    )
    process.exitCode = 1
  })
