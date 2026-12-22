// Isolated local Supabase protocol fixture. No production connections.
import { createServer } from 'node:http'
import { PGlite } from '@electric-sql/pglite'
import { readFileSync, readdirSync } from 'node:fs'
const db = new PGlite()
const id = crypto.randomUUID(),
  user = {
    id,
    email: 'admin@example.invalid',
    role: 'authenticated',
    app_metadata: {},
    user_metadata: {},
  }
const token = [
  { alg: 'HS256', typ: 'JWT' },
  { sub: id, role: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 },
  'fixture',
]
  .map((v) => Buffer.from(JSON.stringify(v)).toString('base64url'))
  .join('.')
await db.exec(
  `create role authenticated;create schema storage;create table storage.buckets(id text,name text,public boolean,file_size_limit int,allowed_mime_types text[]);create table storage.objects(name text,bucket_id text);create role service_role;create role anon;create schema auth;create table auth.users(id uuid primary key,email text);create function auth.uid() returns uuid language sql as $$select '${id}'::uuid$$;grant usage on schema auth to authenticated;`,
)
for (const f of readdirSync('supabase/migrations').sort())
  await db.exec(readFileSync('supabase/migrations/' + f, 'utf8'))
await db.exec(
  `insert into auth.users values('${id}','admin@example.invalid');insert into profiles(id,name,role) values('${id}','Test Admin','Administrator');set role authenticated`,
)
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
    if (
      payload.email === user.email &&
      ((path === '/auth/v1/token' && payload.password === 'fixture') ||
        (path === '/auth/v1/verify' &&
          ['invite', 'recovery'].includes(payload.type) &&
          payload.token === '123456'))
    )
      return send({
        access_token: token,
        refresh_token: 'fixture',
        expires_in: 3600,
        token_type: 'bearer',
        user,
      })
    if (req.headers.authorization !== 'Bearer ' + token) return send({}, 401)
    if (path === '/auth/v1/user') return send(user)
    if (path === '/auth/v1/logout') return send({}, 204)
    if (path === '/rest/v1/rpc/record_progress') {
      const v = JSON.parse(body)
      await db.query('select record_progress($1,$2,$3,$4,$5,$6)', [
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
          await db.query('select transact($1,$2) id', [
            action,
            JSON.stringify(data),
          ])
        ).rows[0].id,
      )
    }
    if (tables.includes(table) && req.method === 'GET')
      return send((await db.query('select * from ' + table)).rows)
    send({}, 404)
  } catch (e) {
    console.error(e.message)
    send({}, 400)
  }
}).listen(55431, '127.0.0.1')
