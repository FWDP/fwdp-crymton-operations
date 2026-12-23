// Only used inside tests/concurrency.mjs's disposable socket-only cluster.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

export async function proveLimits(client) {
  const query = async (text, values) => (await client.query(text, values)).rows
  await query('reset role')
  const users = []
  for (const role of [
    'Requesting Personnel',
    'Accounting Staff',
    'Purchasing Staff',
    'Management',
  ]) {
    const id = crypto.randomUUID()
    await query('insert into auth.users(id) values($1)', [id])
    await query('insert into profiles(id,name,role) values ($1,$2,$3)', [
      id,
      'QA-' + role,
      role,
    ])
    users.push(id)
  }
  const [staff, finance, buyer, reviewer] = users
  const create = async (
    kind,
    suffix,
    status,
    owner,
    project = null,
    party = null,
  ) => {
    const ref = 'QA50ae9ac5da98-' + suffix
    return (
      await query(
        'insert into records(kind,reference,name,status,owner_id,project,party) values($1,$2,$2,$3,$4,$5,$6) returning id',
        [kind, ref, status, owner, project, party],
      )
    )[0].id
  }
  const customer = await create('clients', 'Customer', 'Active', staff)
  const project = await create(
    'projects',
    'Orchid',
    'Active',
    staff,
    null,
    customer,
  )
  await create('projects', 'Restricted', 'Active', staff, null, customer)
  for (const id of users)
    await query('insert into project_access values($1,$2)', [project, id])
  const supplier = await create('suppliers', 'Supply', 'Active', buyer)
  await create(
    'purchase-orders',
    'Materials',
    'Delivered',
    buyer,
    project,
    supplier,
  )
  const budget = await create('budgets', 'Travel', 'Closed', staff, project)
  await query(
    "insert into history(document,actor,status) values($1,$2,'Approved')",
    [budget, reviewer],
  )
  await create('releases', 'Advance', 'Posted', finance, project)
  const proof = readFileSync('scripts/staging-007-proof.sql', 'utf8')
  const counts = () =>
    query(
      'select (select count(*) from records) ledger,(select count(*) from history) history,(select count(*) from notifications) inbox,(select count(*) from audit) audit',
    )
  const before = await counts()
  const results = await client.query(proof)
  assert.equal(results.at(-2).rows[0].enforcement_and_rollback, 'PASS')
  assert.equal(results.at(-1).command, 'ROLLBACK')
  assert.deepEqual(await counts(), before)
  console.log('PASS', results.at(-2).rows[0])
  // Negative control on an ephemeral cluster only. Removing the check must fail the proof.
  await query('begin')
  try {
    await query('alter table records disable trigger check_funding')
    await assert.rejects(
      client.query(proof.replace('begin;', '')),
      /partial release and P1001 expense/,
    )
  } finally {
    await query('rollback')
  }
  assert.deepEqual(await counts(), before)
  console.log(
    'PASS Missing guard detected in private cluster. Counts unchanged.',
  )
}
