import { createHash } from 'node:crypto'
import { gzipSync, gunzipSync } from 'node:zlib'
import { PGlite } from '@electric-sql/pglite'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
const db = new PGlite()
const privateObjects = new Map()
const checksum = (bytes) => createHash('sha256').update(bytes).digest('hex')
const ids = Array.from({ length: 5 }, () => crypto.randomUUID())
const query = async (sql, args = []) => (await db.query(sql, args)).rows
const login = (i) =>
  db.exec("set role authenticated; set request.jwt.claim.sub='" + ids[i] + "'")
const run = async (action, data) =>
  (await query('select transact($1,$2) id', [action, JSON.stringify(data)]))[0]
    .id
const create = (kind, fields = {}) =>
  run('create', {
    kind,
    name: 'Test',
    day: '2026-06-01',
    reference: crypto.randomUUID(),
    ...fields,
  })
const read = async (id) =>
  (await query('select * from records where id=$1', [id]))[0]
const act = async (id, action, fields = {}) =>
  run(action, { id, revision: (await read(id)).revision, ...fields })
test('migrations, RLS and transaction lifecycle', async (t) => {
  await db.exec(
    `create role authenticated;create schema storage;create table storage.buckets(id text,name text,public boolean,file_size_limit int,allowed_mime_types text[]);create table storage.objects(name text,bucket_id text);alter table storage.objects enable row level security;grant usage on schema storage to authenticated;grant select,insert on storage.objects to authenticated;create role service_role;create role anon; create schema auth;create table auth.users(id uuid primary key,email text default 'test@example.invalid');create function auth.uid() returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated;`,
  )
  // Exercise explicit revocations even with permissive legacy defaults.
  await db.exec(
    'alter default privileges in schema public grant all on sequences to anon,authenticated; alter default privileges in schema public grant all on tables to anon,authenticated; alter default privileges grant execute on functions to anon,authenticated',
  )
  for (const f of readdirSync('supabase/migrations').sort())
    await db.exec(readFileSync('supabase/migrations/' + f, 'utf8'))
  for (const [i, role] of [
    'Administrator',
    'Requesting Personnel',
    'Accounting Staff',
    'Purchasing Staff',
    'Requesting Personnel',
  ].entries()) {
    await query('insert into auth.users(id) values($1)', [ids[i]])
    await query("insert into profiles(id,name,role) values($1,'Test',$2)", [
      ids[i],
      role,
    ])
  }
  await db.exec('set role anon')
  await assert.rejects(query('select * from records'), /permission denied/)
  await login(0)
  const party = await create('clients')
  const category = (
    await query('select id from categories where not service')
  )[0].id
  const service = (await query('select id from categories where service'))[0].id
  const project = await create('projects', {
    party,
    category,
    service,
    amount: 5000,
    progress: 0,
    due: '2026-07-01',
  })
  for (const id of ids.slice(1))
    await query('insert into project_access values($1,$2)', [project, id])
  await t.test(
    'budget review, release, reconciliation and visibility',
    async () => {
      await login(1)
      const parent = await create('budgets', {
        project,
        amount: 100,
        due: '2026-06-02',
        detail: 'Travel',
      })
      await act(parent, 'submit')
      await assert.rejects(act(parent, 'approve'), /Action unavailable/)
      await login(4)
      assert.equal(await read(parent), undefined)
      await login(0)
      await act(parent, 'return')
      await login(1)
      await act(parent, 'submit')
      await login(0)
      await act(parent, 'review')
      await act(parent, 'approve', { approved: 90 })
      await login(2)
      await create('releases', { project, parent, amount: 40 })
      await assert.rejects(
        create('releases', { project, parent, amount: 51 }),
        /Action unavailable/,
      )
      await login(1)
      await create('expenses', { project, parent, amount: 35 })
      await assert.rejects(
        create('expenses', { project, parent, amount: 6 }),
        /Exceeds released funds/,
      )
      await act(parent, 'reconcile')
      await login(2)
      await assert.rejects(act(parent, 'close'), /Action unavailable/)
      await assert.rejects(
        create('returns', { project, parent, amount: 6 }),
        /Exceeds released funds/,
      )
      await create('returns', { project, parent, amount: 5 })
      await act(parent, 'close')
      assert.equal((await read(parent)).status, 'Closed')
      await login(3)
      assert.equal(await read(parent), undefined)
      assert.equal((await query('select * from contracts')).length, 0)
    },
  )
  await t.test('purchasing and single conversion', async () => {
    await login(3)
    const party = await create('suppliers')
    const lines = [
      { description: 'Cable', quantity: 3, price: 1.15, unit: 'm' },
    ]
    const parent = await create('purchase-requests', { project, lines })
    assert.equal((await read(parent)).amount, '3.45')
    await act(parent, 'submit')
    await login(0)
    await act(parent, 'approve')
    await login(3)
    await assert.rejects(
      create('purchase-orders', {
        project,
        parent,
        party,
        lines: [{ ...lines[0], price: 1.16 }],
      }),
      /Exceeds approval/,
    )
    assert.equal((await read(parent)).status, 'Approved')
    await create('purchase-orders', { project, parent, party, lines })
    await assert.rejects(
      create('purchase-orders', { project, parent, party, lines }),
      /Action unavailable/,
    )
  })
  await t.test('issued invoices and payment caps', async () => {
    await login(2)
    const parent = await create('billing', {
      project,
      detail: 'Progress billing',
      due: '2026-07-01',
      amount: 50,
    })
    await act(parent, 'issue')
    const payment = await create('collections', {
      project,
      parent,
      amount: 25,
      reference: 'ABC',
    })
    await assert.rejects(
      create('collections', { project, parent, amount: 25, reference: 'abc' }),
      /duplicate/,
    )
    await assert.rejects(
      create('collections', { project, parent, amount: 26 }),
      /Action unavailable/,
    )
    await login(0)
    await assert.rejects(
      act(parent, 'void', { comment: 'Incorrect amount' }),
      /Action unavailable/,
    )
    await act(payment, 'void', { comment: 'Incorrect amount' })
    await act(parent, 'void', { comment: 'Incorrect amount' })
    assert.equal((await read(parent)).status, 'Voided')
    await query('update profiles set active=false where id=$1', [ids[2]])
    await login(2)
    assert.equal(await read(parent), undefined)
    await assert.rejects(
      create('collections', { project, parent, amount: 25 }),
      /Action unavailable/,
    )
  })
  await t.test(
    'rename, subcontractor cost limits, billing and partial payment',
    async () => {
      await login(0)
      const company = await read(party)
      await act(party, 'edit', { ...company, name: 'Renamed' })
      assert.equal((await read((await read(project)).party)).name, 'Renamed')
      const vendor = await create('subcontractors')
      const assignment = await create('assignments', {
        project,
        party: vendor,
        amount: 100,
      })
      await create('personnel-allocations', {
        project,
        parent: assignment,
        amount: 90,
      })
      await assert.rejects(
        create('personnel-allocations', {
          project,
          parent: assignment,
          amount: 11,
        }),
        /Action unavailable/,
      )
      const parent = await create('subcontractor-billing', {
        project,
        parent: assignment,
        amount: 95,
      })
      await act(parent, 'issue')
      await create('subcontractor-payments', { project, parent, amount: 65 })
      await assert.rejects(
        create('subcontractor-payments', { project, parent, amount: 31 }),
        /Action unavailable/,
      )
    },
  )
  await t.test(
    'restricted evidence, rejection, inbox and mock outbox idempotency',
    async () => {
      await login(1)
      await query('select email_preference(true)')
      const b = await create('budgets', {
        project,
        amount: 45,
        detail: 'Transport',
        due: '2026-07-01',
      })
      const pdf = b + '/' + crypto.randomUUID() + '.pdf'
      await query("insert into storage.objects values($1,'evidence')", [pdf])
      privateObjects.set(
        pdf,
        Buffer.from('%PDF-1.4\n% synthetic expense fixture\n%%EOF'),
      )
      await act(b, 'submit')
      await login(4)
      assert.equal((await query('select * from storage.objects')).length, 0)
      assert.equal(
        (await query('select * from notifications where document=$1', [b]))
          .length,
        0,
      )
      await assert.rejects(
        query('select * from next_delivery()'),
        /permission denied/,
      )
      await login(0)
      await act(b, 'reject')
      await db.exec('reset role')
      await query('select reminders()')
      const counts = async () =>
        await query(
          "select count(*)::int n from notifications where event like 'Reminder %'",
        )
      const before = await counts()
      assert.ok(before[0].n > 0)
      await query('select reminders()')
      assert.deepEqual(await counts(), before)
      const [failed] = await query('select * from next_delivery()')
      assert.ok(failed)
      await query("update delivery_attempts set result='failed' where id=$1", [
        failed.attempt,
      ])
      const seen = new Set()
      for (let i = 0; i < 50; i++) {
        const [next] = await query('select * from next_delivery()')
        if (!next) break
        assert.notEqual(next.message, failed.message)
        assert.equal(seen.has(next.message), false)
        seen.add(next.message)
        await query("update delivery_attempts set result='mock' where id=$1", [
          next.attempt,
        ])
      }
      assert.ok(seen.size > 0 && seen.size < 50)
      for (let attempt = 2; attempt <= 4; attempt++) {
        await query(
          "update delivery_attempts set started=now()-interval '11 minutes' where notification=$1",
          [failed.message],
        )
        const [retry] = await query('select * from next_delivery()')
        assert.equal(retry.message, failed.message)
        await query(
          "update delivery_attempts set result='failed' where id=$1",
          [retry.attempt],
        )
      }
      await query(
        "update delivery_attempts set started=now()-interval '11 minutes' where notification=$1",
        [failed.message],
      )
      assert.deepEqual(await query('select * from next_delivery()'), [])
      await login(0)
      for (const table of ['history', 'audit']) {
        await assert.rejects(
          query('delete from ' + table + ' where false'),
          /permission denied/,
        )
        await assert.rejects(
          query('update ' + table + ' set actor=auth.uid() where false'),
          /permission denied/,
        )
      }
    },
  )
  await t.test(
    'project progress enforces membership, roles, revision checks and audit attribution',
    async () => {
      const post = (revision, progress = 60, stage = 'On hold') =>
        query(
          "select record_progress($1,$2,$3,$4,'Waiting for material',null)",
          [project, revision, progress, stage],
        )
      await login(0)
      const rev = (await read(project)).revision
      await assert.rejects(
        query('update profiles set active=false where id=$1', [ids[0]]),
        /second administrator/,
      )
      await query("update profiles set role='Project Staff' where id=$1", [
        ids[4],
      ])
      await query('delete from project_access where person=$1', [ids[4]])
      await login(4)
      assert.equal(await read(project), undefined)
      await assert.rejects(post(rev), /Action unavailable/)
      assert.equal(
        (
          await query(
            "update profiles set role='Administrator' where id=$1 returning id",
            [ids[4]],
          )
        ).length,
        0,
      )
      await login(0)
      await query('insert into project_access values($1,$2)', [project, ids[4]])
      await login(4)
      await assert.rejects(post(rev, 80, 'Completed'), /Action unavailable/)
      await post(rev)
      await assert.rejects(post(rev), /Action unavailable/)
      assert.equal((await read(project)).progress, 60)
      assert.equal(
        (await query('select author from project_updates'))[0].author,
        ids[4],
      )
      await login(1)
      await assert.rejects(post(rev + 1), /Action unavailable/)
      await assert.rejects(
        query('update project_updates set progress=1'),
        /permission denied/,
      )
      await login(0)
      assert.equal(
        (
          await query("select actor from audit where entity='project_updates'")
        )[0].actor,
        ids[4],
      )
    },
  )
  await t.test(
    'direct project editor also validates completion and keeps progress history',
    async () => {
      await login(0)
      const original = await read(project)
      await assert.rejects(
        act(project, 'edit', {
          ...original,
          progress: 100,
          completed: '2099-01-01',
        }),
        /Action unavailable/,
      )
      await act(project, 'edit', { ...original, progress: 75 })
      assert.equal(
        (
          await query(
            'select stage from project_updates where project=$1 order by revision desc',
            [project],
          )
        )[0].stage,
        'In progress',
      )
    },
  )
  await t.test(
    'all application tables have RLS, anon has no table or RPC privileges',
    async () => {
      await db.exec('reset role')
      const tables = await query(
        "select tablename,rowsecurity from pg_tables where schemaname='public'",
      )
      assert.equal(tables.length, 13)
      for (const table of tables) {
        assert.equal(table.rowsecurity, true, table.tablename)
        const [access] = await query(
          "select has_table_privilege('anon',$1,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') permitted",
          ['public.' + table.tablename],
        )
        assert.equal(access.permitted, false, table.tablename)
      }
      assert.deepEqual(
        await query(
          "select relname from pg_class where relkind='S' and relnamespace='public'::regnamespace and (has_sequence_privilege('anon',oid,'SELECT,UPDATE,USAGE') or has_sequence_privilege('authenticated',oid,'SELECT,UPDATE,USAGE'))",
        ),
        [],
      )
      const publicFunctions = await query(
        "select proname,has_function_privilege('anon',oid,'EXECUTE') anon_access,has_function_privilege('authenticated',oid,'EXECUTE') user_access from pg_proc where pronamespace='public'::regnamespace",
      )
      assert.deepEqual(
        publicFunctions.filter((x) => x.anon_access),
        [],
      )
      assert.deepEqual(
        publicFunctions
          .filter((x) => x.user_access)
          .map((x) => x.proname)
          .sort(),
        ['email_preference', 'record_progress', 'transact'],
      )
      assert.deepEqual(
        await query(
          "select proname from pg_proc where pronamespace='ops'::regnamespace and has_function_privilege('authenticated',oid,'EXECUTE') order by proname",
        ),
        ['assigned', 'can', 'visible'].map((proname) => ({ proname })),
      )
      await db.exec('set role anon')
      await assert.rejects(create('clients'), /permission denied/)
      await assert.rejects(query('select reminders()'), /permission denied/)
    },
  )
  await t.test(
    'purchasing cannot read or change financial records or grant privileges',
    async () => {
      await login(0)
      const invoice = await create('billing', {
        project,
        detail: 'Final billing',
        amount: 100,
        due: '2026-07-01',
      })
      await act(invoice, 'issue')
      await login(3)
      assert.equal(await read(invoice), undefined)
      assert.deepEqual(
        await query('select * from history where document=$1', [invoice]),
        [],
      )
      await assert.rejects(
        create('collections', { parent: invoice, project, amount: 5 }),
        /Action unavailable/,
      )
      await assert.rejects(
        run('void', { id: invoice, revision: 2, comment: 'Not permitted' }),
        /Action unavailable/,
      )
      await assert.rejects(
        query('insert into project_access values($1,$2)', [project, ids[0]]),
        /row-level security/,
      )
      assert.deepEqual(
        await query("update roles set rights=array['finance'] returning name"),
        [],
      )
      await assert.rejects(
        query("select ops.can_for($1,'admin')", [ids[0]]),
        /permission denied/,
      )
      await assert.rejects(
        query('select * from next_delivery()'),
        /permission denied/,
      )
      assert.deepEqual(await query('select * from audit'), [])
      await login(0)
      assert.equal((await read(invoice)).status, 'Issued')
      await assert.rejects(query('delete from audit'), /permission denied/)
      await assert.rejects(
        query("update history set status='Changed'"),
        /permission denied/,
      )
    },
  )
  await t.test(
    'accounting sees assigned PO summaries without request, supplier or item access',
    async () => {
      await login(0)
      await query('update profiles set active=true where id=$1', [ids[2]])
      const [order] = await query(
        "select id,parent from records where kind='purchase-orders'",
      )
      await login(2)
      assert.equal((await read(order.id)).amount, '3.45')
      assert.equal(await read(order.parent), undefined)
      assert.deepEqual(await query('select * from items'), [])
      assert.deepEqual(
        await query("select * from records where kind='suppliers'"),
        [],
      )
      await assert.rejects(act(order.id, 'deliver'), /Action unavailable/)
      await login(0)
      await query('delete from project_access where person=$1', [ids[2]])
      await login(2)
      assert.equal(await read(order.id), undefined)
      assert.deepEqual(await query('select * from contracts'), [])
      await assert.rejects(
        create('billing', {
          project,
          amount: 5,
          detail: 'Final billing',
          due: '2026-07-01',
        }),
        /Action unavailable/,
      )
    },
  )
  await t.test(
    'unrelated permissive Storage policies cannot widen private evidence access',
    async () => {
      await db.exec(
        'reset role; grant usage on schema storage to anon; grant all on storage.objects to authenticated,anon; create policy other_app on storage.objects for all using(true) with check(true)',
      )
      await login(1)
      const request = await create('budgets', {
        project,
        amount: 15,
        detail: 'Food',
        due: '2026-06-02',
      })
      const path = request + '/' + crypto.randomUUID() + '.png'
      const upload = (name) =>
        query("insert into storage.objects values($1,'evidence')", [name])
      await upload(path)
      privateObjects.set(
        path,
        Buffer.from(
          'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
          'base64',
        ),
      )
      await assert.rejects(
        upload(request + '/' + crypto.randomUUID() + '.exe'),
        /row-level security/,
      )
      assert.deepEqual(
        await query(
          'delete from storage.objects where name=$1 returning name',
          [path],
        ),
        [],
      )
      await act(request, 'submit')
      await assert.rejects(
        upload(request + '/' + crypto.randomUUID() + '.jpg'),
        /row-level security/,
      )
      await login(4)
      assert.deepEqual(await query('select * from storage.objects'), [])
      await assert.rejects(upload(path), /row-level security/)
      await db.exec('set role anon')
      assert.deepEqual(await query('select * from storage.objects'), [])
      await assert.rejects(upload(path), /row-level security/)
    },
  )
  await t.test(
    'administrator cannot approve own budget or archive linked customer',
    async () => {
      await login(0)
      const budget = await create('budgets', {
        project,
        amount: 25000,
        due: '2026-06-05',
        detail: 'Transport',
      })
      await act(budget, 'submit')
      await assert.rejects(
        act(budget, 'approve', { approved: 22000 }),
        /Action unavailable/,
      )
      await assert.rejects(act(party, 'archive'), /Action unavailable/)
      assert.equal((await read(budget)).status, 'Submitted')
      assert.equal((await read(party)).archived, false)
    },
  )
  await t.test(
    'management and project staff cannot promote themselves or post collections',
    async () => {
      for (const role of ['Management', 'Project Staff']) {
        await login(0)
        await query('update profiles set role=$1 where id=$2', [role, ids[4]])
        await login(4)
        assert.equal((await read(project)).id, project)
        assert.deepEqual(
          await query(
            "update profiles set role='Administrator' where id=$1 returning id",
            [ids[4]],
          ),
          [],
        )
        assert.equal(
          (await query('select role from profiles where id=$1', [ids[4]]))[0]
            .role,
          role,
        )
        await assert.rejects(
          create('collections', { project, amount: 100 }),
          /Action unavailable/,
        )
        await assert.rejects(create('clients'), /Action unavailable/)
        assert.deepEqual(await query('select * from audit'), [])
      }
    },
  )
  await t.test(
    'isolated restore of identity links, private fixture bytes, role restrictions and ledger',
    async () => {
      await db.exec('reset role')
      const check = readFileSync('scripts/staging-finance-check.sql', 'utf8')
      assert.deepEqual(await query(check), [
        {
          guard_installed: true,
          overdrawn: 0,
          over_approval: 0,
          unbalanced_closed: 0,
        },
      ])
      const sql = `select
      (select count(*)::int from auth.users u join profiles p on p.id=u.id) as identities,
      (select jsonb_agg(name order by name) from storage.objects where bucket_id='evidence') as objects,
      (select jsonb_agg(jsonb_build_array(id,amount,status,approved) order by id) from records) as ledger,
      (select count(*)::int from audit) as events`
      const original = await query(sql)
      assert.ok(
        original[0].identities >= 5 &&
          original[0].objects.length &&
          original[0].ledger.length &&
          original[0].events,
      )
      const links =
        'select u.id,p.role,p.active from auth.users u join profiles p on p.id=u.id order by u.id'
      const identities = await query(links)
      const hashes = new Map(
        [...privateObjects].map(([key, value]) => [key, checksum(value)]),
      )
      const archive = gzipSync(
        JSON.stringify(
          [...privateObjects].map(([key, value]) => [
            key,
            value.toString('base64'),
          ]),
        ),
      )
      const snapshot = await db.dumpDataDir()
      const isolated = new PGlite({ loadDataDir: snapshot })
      try {
        assert.deepEqual((await isolated.query(sql)).rows, original)
        assert.deepEqual((await isolated.query(check)).rows, await query(check))
        assert.deepEqual((await isolated.query(links)).rows, identities)
        const restored = new Map(JSON.parse(gunzipSync(archive).toString()))
        assert.equal(restored.size, 2)
        for (const i of [1, 3]) {
          await isolated.exec(
            "set role authenticated; set request.jwt.claim.sub='" +
              ids[i] +
              "'",
          )
          const visible = (
            await isolated.query(
              "select name from storage.objects where bucket_id='evidence' order by name",
            )
          ).rows.map((r) => r.name)
          assert.deepEqual(visible, i === 1 ? original[0].objects : [])
          for (const key of visible)
            assert.equal(
              checksum(Buffer.from(restored.get(key), 'base64')),
              hashes.get(key),
            )
        }
        await isolated.exec('set role anon')
        await assert.rejects(
          isolated.query('select * from records'),
          /permission denied/,
        )
      } finally {
        await isolated.close()
      }
    },
  )
  await db.close()
})
