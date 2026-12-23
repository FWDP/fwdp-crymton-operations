import { proveLimits } from './limits-proof.mjs'
// Run with pg installed and PostgreSQL binaries on PATH. Only a new,
// private Unix socket cluster is used. No external connection string.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
const { Client } = createRequire(import.meta.url)('pg')
const host = mkdtempSync('/tmp/crymton-local-')
const dir = host + '/data'
const run = (bin, ...args) =>
  execFileSync(bin, ['-D', dir, ...args], { stdio: 'pipe' })
run('initdb', '-A', 'trust', '-U', 'postgres', '--no-locale', '-E', 'UTF8')
run(
  'pg_ctl',
  '-l',
  host + '/server.log',
  '-o',
  "-h '' -k " + host,
  '-w',
  'start',
)
const clients = [1, 2].map(
  () =>
    new Client({
      host,
      user: 'postgres',
      database: 'postgres',
      port: 5432,
      ssl: false,
    }),
)
try {
  const [a, b] = clients
  await Promise.all(clients.map((c) => c.connect()))
  console.log(
    'Local PostgreSQL',
    (await a.query('show server_version')).rows[0].server_version,
  )
  const schema = readFileSync('tests/database.mjs', 'utf8').match(
    /`(create role authenticated;[^`]+)`/,
  )[1]
  await a.query(schema)
  for (const file of readdirSync('supabase/migrations').sort())
    await a.query(readFileSync('supabase/migrations/' + file, 'utf8'))
  const user = crypto.randomUUID()
  await a.query('insert into auth.users(id) values($1)', [user])
  await a.query(
    "insert into profiles(id,name,role) values($1,'QA','Administrator')",
    [user],
  )
  for (const c of clients)
    await c.query(
      "set statement_timeout='5s'; set role authenticated; set request.jwt.claim.sub='" +
        user +
        "'",
    )
  const create = async (c, kind, fields = {}) =>
    (
      await c.query("select transact('create',$1) id", [
        JSON.stringify({
          kind,
          name: 'QA',
          reference: crypto.randomUUID(),
          day: '2026-01-01',
          ...fields,
        }),
      ])
    ).rows[0].id
  const party = await create(a, 'clients')
  const { rows } = await a.query('select * from categories')
  const project = await create(a, 'projects', {
    party,
    category: rows.find((x) => !x.service).id,
    service: rows.find((x) => x.service).id,
    progress: 0,
    due: '2026-12-31',
    amount: 350000,
  })
  const parent = await create(a, 'billing', {
    project,
    detail: 'Final billing',
    amount: 350000,
    due: '2026-12-31',
  })
  await a.query("select transact('issue',$1)", [
    JSON.stringify({ id: parent, revision: 1 }),
  ])
  await a.query('begin')
  const pay = (c) =>
    create(c, 'collections', { project, parent, amount: 255000 })
  await pay(a)
  const second = assert.rejects(pay(b), /Action unavailable/)
  await a.query('select pg_sleep(0.2)')
  assert.equal(
    (await a.query('select cardinality(pg_blocking_pids($1)) n', [b.processID]))
      .rows[0].n,
    1,
  )
  await a.query('commit')
  await second
  const totals = (
    await a.query(
      'select count(*)::int n,sum(amount)::int paid from records where parent=$1',
      [parent],
    )
  ).rows[0]
  assert.deepEqual(totals, { n: 1, paid: 255000 })
  console.log(
    'PASS Two connections. Second collection blocked on lock, then refused. One PHP 255000 payment against PHP 350000.',
  )
  const owner = crypto.randomUUID()
  await a.query('reset role')
  await a.query('insert into auth.users(id) values($1)', [owner])
  await a.query(
    "insert into profiles(id,name,role) values($1,'QA owner','Requesting Personnel')",
    [owner],
  )
  await a.query('insert into project_access values($1,$2)', [project, owner])
  await a.query(
    "set role authenticated; set request.jwt.claim.sub='" + owner + "'",
  )
  const budget = await create(a, 'budgets', {
    project,
    amount: 100,
    detail: 'Test',
    due: '2026-12-31',
  })
  await a.query("select transact('submit',$1)", [
    JSON.stringify({ id: budget, revision: 1 }),
  ])
  await b.query("select transact('approve',$1)", [
    JSON.stringify({ id: budget, revision: 2, approved: 90 }),
  ])
  await create(b, 'releases', { project, parent: budget, amount: 40 })
  await a.query('begin')
  await create(a, 'expenses', { project, parent: budget, amount: 35 })
  const competing = assert.rejects(
    create(b, 'returns', { project, parent: budget, amount: 6 }),
    /Exceeds released funds/,
  )
  await a.query('select pg_sleep(0.2)')
  assert.equal(
    (await a.query('select cardinality(pg_blocking_pids($1)) n', [b.processID]))
      .rows[0].n,
    1,
  )
  await a.query('commit')
  await competing
  await create(b, 'returns', { project, parent: budget, amount: 5 })
  console.log(
    'PASS Partial release 40. Concurrent return 6 waited for expense 35 then failed. Return 5 accepted.',
  )
  await proveLimits(a)
} finally {
  await Promise.allSettled(clients.map((c) => c.end()))
  run('pg_ctl', '-w', 'stop')
}
