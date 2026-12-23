import {
  mkdirSync,
  writeFileSync,
  renameSync,
  existsSync,
  readFileSync,
} from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { randomBytes } from 'node:crypto'
export const manual = [
  'QA-35 Confirm deployed Git SHA, development project, disabled business delivery and Vercel team access.',
  'QA-36 Privately verify invitation and recovery mail, expired and reused codes, old password refusal, refresh after expiry and MFA if enabled.',
  'QA-37 Check authenticated REST and RPC policies with authorized development sessions, audit immutability and attribution against stored rows. Review the disposable account after interruption.',
  'QA-38 Review true database lock timing, printed totals, partial releases, overspend policy, variance approvals and additional acceptance cases in MAC_HOSTED_QA.md.',
  'QA-39 Confirm reminder scheduling, deduplication and provider outage handling in isolation. Live business email remains deferred pending separate approval.',
  'QA-40 Obtain separate isolated restore evidence for Auth, private files and balances, business, security and recovery sign-offs. Never restore over staging.',
]
export const cases = [
  'QA-35 Preview health and dashboard',
  'QA-36 Disposable invitation and activation',
  'QA-36 Recovery and logout',
  'QA-36 Role change, disable and reactivate',
  'QA-37 Six role sessions and direct URLs',
  'QA-37 Project grants and scope',
  'QA-38 Purchasing and single conversion',
  'QA-38 Subcontract and partial settlement',
  'QA-37 Private receipt and denial',
  'QA-38 Approval, release, expenses and return',
  'QA-38 Billing, competing payments and duplicates',
  'QA-38 Accounting, Excel and CSV',
  'QA-39 Inbox and read state',
  'QA-37 Audit visibility and access revocation',
]
export const regressionCases = [
  cases[0],
  cases[4],
  'QA-37 Revoked and restricted projects',
  'QA-38 Converted request and delivered order',
  'QA-38 Subcontractor outstanding balance',
  'QA-37 Authorized private bytes and buyer denial',
  'QA-38 Closed budget and history',
  'QA-38 Invoice, single posted receipt and balance',
  'QA-38 Accounting, print media, Excel and CSV',
  'QA-39 Existing notification visibility',
]
const reasons = [
  'Operator action or private session required',
  'Timed out waiting for browser state',
  'Unexpected response or assertion',
  'Interrupted before completion',
  'Prerequisite incomplete',
]
export const shots = ['budget', 'invoice', 'project']
export function save(path, value) {
  writeFileSync(path + '.pending', JSON.stringify(value, null, 2), {
    mode: 0o600,
  })
  renameSync(path + '.pending', path)
}
export function openRun(root, revision, fresh, regression = false) {
  const plan = regression ? regressionCases : cases
  mkdirSync(root, { recursive: true, mode: 0o700 })
  const current = join(root, 'current.json')
  const id =
    !fresh && existsSync(current)
      ? JSON.parse(readFileSync(current)).id
      : 'QA' + randomBytes(6).toString('hex')
  if (!/^QA[a-f0-9]{12}$/.test(id) || !/^([a-f0-9]{40})$/.test(revision))
    throw Error()
  const dir = join(root, id),
    out = join(dir, 'evidence'),
    progress = join(dir, 'progress.json')
  mkdirSync(out, { recursive: true, mode: 0o700 })
  const state = existsSync(progress)
    ? JSON.parse(readFileSync(progress))
    : {
        revision,
        regression,
        id,
        records: {},
        done: {},
        names: {},
        pending: {},
        totals: {},
        photos: [],
        results: plan.map(() => 'BLOCKED'),
      }
  if (
    state.revision !== revision ||
    state.id !== id ||
    Boolean(state.regression) !== regression ||
    state.results.length !== plan.length
  )
    throw Error('revision')
  state.reason ??= {}
  save(current, { id })
  function snapshot() {
    save(progress, state)
    const results = plan.map((name, i) => ({
      name,
      reason:
        state.results[i] === 'PASS'
          ? ''
          : reasons[state.results[i] === 'RUNNING' ? 3 : state.reason[i]] ||
            'Not yet verified',
      status: ['PASS', 'FAIL', 'BLOCKED', 'RUNNING'].includes(state.results[i])
        ? state.results[i]
        : 'BLOCKED',
    }))
    const amounts = Object.fromEntries(
      [
        'contract',
        'materials',
        'subcontract',
        'requested',
        'approved',
        'released',
        'spent',
        'returned',
        'billing',
        'collected',
        'outstanding',
        'cost',
        'profit',
      ]
        .filter((k) => Number.isFinite(state.totals[k]))
        .map((k) => [k, state.totals[k]]),
    )
    const photos = shots
      .filter(
        (k) => state.photos.includes(k) && existsSync(join(out, k + '.png')),
      )
      .map((k) => k + '.png')
    const report = {
      id,
      revision,
      mode: regression ? 'Read-only QA50ae9ac5da98' : 'Full synthetic workflow',
      revisionSource: 'Operator confirmed Vercel source against Git',
      updatedUTC: new Date().toISOString(),
      results,
      amounts,
      manual,
      photos,
      ready: false,
    }
    save(join(out, 'results.json'), report)
    save(join(out, 'financial.json'), amounts)
    writeFileSync(join(out, 'manual.txt'), manual.join('\n\n'))
    writeFileSync(
      join(out, 'index.html'),
      `<!doctype html><meta charset="utf-8"><title>CRYMTON hosted QA</title><style>body{max-width:920px;margin:3em auto;font:16px system-ui;color:#012133}td{padding:8px;border-bottom:1px solid #ddd}.PASS{color:teal}.FAIL{color:firebrick}img{max-width:100%}</style><h1>CRYMTON hosted QA · ${id}</h1><p>${revision} · operator confirmed · ${report.updatedUTC}</p><p>${report.mode}. Internal only. Manual review required. RUNNING indicates incomplete work.</p><table>${results.map((r) => '<tr><td>' + r.name + '</td><td class="' + r.status + '">' + r.status + '</td><td>' + r.reason + '</td></tr>').join('')}</table><h2>Observed PHP</h2><pre>${JSON.stringify(amounts, null, 2)}</pre><h2>Human verification</h2>${manual.map((t) => '<p>' + t + '</p>').join('')}${photos.map((f) => '<h3>' + f + '</h3><img src="' + f + '">').join('')}`,
    )
    // Build a fresh archive every time. Never recurse over the run directory.
    const tmp = join(dir, 'pack-' + randomBytes(6).toString('hex') + '.zip')
    execFileSync(
      '/usr/bin/zip',
      [
        '-q',
        tmp,
        'index.html',
        'results.json',
        'financial.json',
        'manual.txt',
        ...photos,
      ],
      { cwd: out },
    )
    renameSync(tmp, join(dir, 'evidence.zip'))
  }
  return { state, dir, out, snapshot }
}
