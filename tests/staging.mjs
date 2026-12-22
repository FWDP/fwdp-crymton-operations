// Isolated local Supabase protocol fixture. No production connections.
import { createServer } from 'node:http'
import { PGlite } from '@electric-sql/pglite'
import { readFileSync, readdirSync } from 'node:fs'
const db = new PGlite()
const accounts = [
  ['admin', 'Administrator'],
  ['buyer', 'Purchasing Staff'],
  ['finance', 'Accounting Staff'],
  ['disabled', 'Administrator'],
].map(([name, role]) => {
  const id = crypto.randomUUID()
  const user = {
    id,
    email: name + '@example.invalid',
    role: 'authenticated',
    app_metadata: {},
    user_metadata: {},
  }
  const token = [
    { alg: 'HS256', typ: 'JWT' },
    {
      sub: id,
      role: 'authenticated',
      exp: Math.floor(Date.now() / 1000) + 3600,
    },
    'fixture',
  ]
    .map((v) => Buffer.from(JSON.stringify(v)).toString('base64url'))
    .join('.')
  return { name, role, user, token }
})
await db.exec(
  `create role authenticated;create schema storage;create table storage.buckets(id text,name text,public boolean,file_size_limit int,allowed_mime_types text[]);create table storage.objects(name text,bucket_id text);create role service_role;create role anon;create schema auth;create table auth.users(id uuid primary key,email text);create function auth.uid() returns uuid language sql as $$select current_setting('request.jwt.claim.sub',true)::uuid$$;grant usage on schema auth to authenticated;`,
)
for (const f of readdirSync('supabase/migrations').sort())
  await db.exec(readFileSync('supabase/migrations/' + f, 'utf8'))
for (const { name, role, user } of accounts) {
  await db.query('insert into auth.users values($1,$2)', [user.id, user.email])
  await db.query(
    'insert into profiles(id,name,role,active) values($1,$2,$3,$4)',
    [user.id, name, role, name !== 'disabled'],
  )
}
await db.exec('set role authenticated')
const tables =
  'profiles roles organization records items categories contracts project_access project_updates audit notifications history'.split(
    ' ',
  )
createServer(async (req, res) => {
  const path = req.url.split('?')[0],
    table = path.split('/').at(-1)
  const send = (data, status = 200) => {
    res.writeHead(status, { 'Content-Type': 'application/json' })
    res.end(
      JSON.stringify(data, (key, value) =>
        ['day', 'due', 'completed'].includes(key) && value
          ? value.slice(0, 10)
          : value,
      ),
    )
  }
  try {
    let body = ''
    for await (const chunk of req) body += chunk
    if (path === '/auth/v1/recover') return send({}, 503)
    const payload = body ? JSON.parse(body) : {}
    const login = accounts.find((a) => a.user.email === payload.email)
    if (
      login &&
      ((path === '/auth/v1/token' && payload.password === 'fixture') ||
        (path === '/auth/v1/verify' &&
          ['invite', 'recovery'].includes(payload.type) &&
          payload.token === '123456'))
    )
      return send({
        access_token: login.token,
        refresh_token: 'fixture',
        expires_in: 3600,
        token_type: 'bearer',
        user: login.user,
      })
    const current = accounts.find(
      (a) => 'Bearer ' + a.token === req.headers.authorization,
    )
    if (!current) return send({}, 401)
    const { user } = current
    const query = (sql, params = []) =>
      db.transaction(async (tx) => {
        await tx.query("select set_config('request.jwt.claim.sub',$1,true)", [
          user.id,
        ])
        return tx.query(sql, params)
      })
    if (path === '/auth/v1/user') return send(user)
    if (path === '/auth/v1/logout') return send({}, 204)
    if (path === '/rest/v1/rpc/record_progress') {
      const v = JSON.parse(body)
      await query('select record_progress($1,$2,$3,$4,$5,$6)', [
        v.project_id,
        v.expected_revision,
        v.percent_done,
        v.next_stage,
        v.update_note,
        v.completion,
      ])
      return send(null, 204)
    }
    if (path === '/rest/v1/rpc/transact') {
      const { action, data } = JSON.parse(body)
      return send(
        (
          await query('select transact($1,$2) id', [
            action,
            JSON.stringify(data),
          ])
        ).rows[0].id,
      )
    }
    if (tables.includes(table) && req.method === 'GET') {
      const filter = new URL(req.url, 'http://localhost').searchParams.get('id')
      const result = filter?.startsWith('eq.')
        ? await query('select * from ' + table + ' where id=$1', [
            filter.slice(3),
          ])
        : await query('select * from ' + table)
      return send(result.rows)
    }
    send({}, 404)
  } catch (e) {
    console.error(e.message)
    send({}, 400)
  }
}).listen(55431, '127.0.0.1')
