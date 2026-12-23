// Isolated local Supabase protocol fixture. No production connections.
import { createServer } from 'node:http'
import { PGlite } from '@electric-sql/pglite'
import { readFileSync, readdirSync } from 'node:fs'
const db = new PGlite()
const accounts = [
  ['admin', 'Administrator'],
  ['buyer', 'Purchasing Staff'],
  ['finance', 'Accounting Staff'],
  ['management', 'Management'],
  ['site', 'Project Staff'],
  ['staff', 'Requesting Personnel'],
  ['invited', 'Requesting Personnel'],
  ['orphan', 'Requesting Personnel'],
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
  `create role authenticated;create schema storage;create table storage.buckets(id text,name text,public boolean,file_size_limit int,allowed_mime_types text[]);create table storage.objects(name text,bucket_id text);alter table storage.objects enable row level security;grant usage on schema storage to authenticated;grant select,insert on storage.objects to authenticated;create role service_role;create role anon;create schema auth;create table auth.users(id uuid primary key,email text);create function auth.uid() returns uuid language sql as $$select current_setting('request.jwt.claim.sub',true)::uuid$$;grant usage on schema auth to authenticated;`,
)
for (const f of readdirSync('supabase/migrations').sort())
  await db.exec(readFileSync('supabase/migrations/' + f, 'utf8'))
for (const { name, role, user } of accounts) {
  await db.query('insert into auth.users values($1,$2)', [user.id, user.email])
  if (name === 'invited' || name === 'orphan') continue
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
        ['amount', 'approved', 'quantity', 'price'].includes(key) &&
        value != null
          ? Number(value)
          : ['day', 'due', 'completed'].includes(key) && value
            ? value.slice(0, 10)
            : value,
      ),
    )
  }
  try {
    const chunks = []
    for await (const chunk of req) chunks.push(chunk)
    const upload =
      path.startsWith('/storage/v1/object/evidence/') && req.method === 'POST'
    const body = upload ? '' : Buffer.concat(chunks).toString()
    if (path === '/auth/v1/recover') return send({}, 503)
    const payload = body ? JSON.parse(body) : {}
    const login = accounts.find((a) => a.user.email === payload.email)
    if (
      path === '/auth/v1/invite' &&
      login?.name === 'invited' &&
      req.headers.authorization === 'Bearer fixture-admin'
    )
      return send(login.user)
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
    const params = new URL(req.url, 'http://localhost').searchParams
    const eq = (key) => params.get(key)?.slice(3)
    if (table === 'profiles' && req.method === 'POST') {
      await query('insert into profiles(id,name,role) values($1,$2,$3)', [
        payload.id,
        payload.name,
        payload.role,
      ])
      return send(null, 201)
    }
    if (table === 'profiles' && req.method === 'PATCH') {
      await query('update profiles set name=$1,role=$2,active=$3 where id=$4', [
        payload.name,
        payload.role,
        payload.active,
        eq('id'),
      ])
      return send(null, 204)
    }
    if (table === 'notifications' && req.method === 'PATCH') {
      await query(
        'update notifications set seen=true where recipient=$1 and ($2::bigint is null or id=$2)',
        [eq('recipient'), eq('id')],
      )
      return send(null, 204)
    }
    if (table === 'project_access' && req.method === 'POST') {
      await query('insert into project_access(project,person) values($1,$2)', [
        payload.project,
        payload.person,
      ])
      return send(null, 201)
    }
    if (table === 'project_access' && req.method === 'DELETE') {
      await query('delete from project_access where project=$1 and person=$2', [
        eq('project'),
        eq('person'),
      ])
      return send(null, 204)
    }
    if (upload) {
      const name = path.split('/evidence/')[1]
      await query(
        "insert into storage.objects(name,bucket_id) values($1,'evidence')",
        [name],
      )
      return send({ Key: name })
    }
    if (path === '/storage/v1/object/list/evidence') {
      return send(
        (
          await query(
            "select split_part(name,'/',2) name from storage.objects where split_part(name,'/',1)=$1",
            [payload.prefix.replace(/\/$/, '')],
          )
        ).rows,
      )
    }
    if (path.startsWith('/storage/v1/object/') && req.method === 'GET') {
      const names = await query(
        'select name from storage.objects where name=$1',
        [path.split('/evidence/')[1]],
      )
      if (!names.rows.length) return send({}, 404)
      res.end('%PDF-fixture')
      return
    }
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
      return send(
        result.rows.filter((row) => !eq('name') || row.name === eq('name')),
      )
    }
    send({}, 404)
  } catch (e) {
    console.error(e.message)
    send({ code: e.code }, 400)
  }
}).listen(55431, '127.0.0.1')
