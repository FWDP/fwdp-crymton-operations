import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { openRun } from './report.mjs'
test('progress is private, resume is revision-bound and ZIP uses an explicit file list', () => {
  const root = mkdtempSync(join(tmpdir(), 'hosted-check-')),
    rev = 'a'.repeat(40)
  const run = openRun(root, rev, false)
  const marker = 'LOCAL_ONLY_MARKER'
  run.state.names.admin = marker
  run.state.records.project = marker
  run.state.totals.unexpected = marker
  run.state.results[0] = 'PASS'
  run.state.results[1] = 'RUNNING'
  run.state.results[2] = 'FAIL'
  run.state.reason[2] = 1
  writeFileSync(join(run.out, 'session.json'), marker)
  run.snapshot()
  const resumed = openRun(root, rev, false)
  assert.equal(resumed.state.id, run.state.id)
  assert.equal(resumed.state.results[0], 'PASS')
  const zip = join(run.dir, 'evidence.zip')
  assert.deepEqual(
    execFileSync('unzip', ['-Z1', zip], { encoding: 'utf8' })
      .trim()
      .split('\n'),
    ['index.html', 'results.json', 'financial.json', 'manual.txt'],
  )
  assert(
    !execFileSync('unzip', ['-p', zip], { encoding: 'utf8' }).includes(marker),
  )
  const results = JSON.parse(readFileSync(join(run.out, 'results.json')))
  assert.equal(results.ready, false)
  assert.match(results.results[1].reason, /Interrupted/)
  assert.match(results.results[2].reason, /Timed out/)
  assert.throws(() => openRun(root, 'b'.repeat(40), false))
  assert.notEqual(openRun(root, rev, true).state.id, run.state.id)
})
test('targeted evidence is independent of writes and never claims lifecycle coverage', () => {
  const root = mkdtempSync(join(tmpdir(), 'readonly-check-'))
  const revision = '1'.repeat(40)
  const run = openRun(root, revision, false, true)
  run.snapshot()
  assert.throws(() => openRun(root, revision, false, false))
  const data = JSON.parse(readFileSync(join(run.out, 'results.json')))
  assert.equal(data.results.length, 10)
  assert.ok(
    data.results.every(
      (x) => x.status === 'BLOCKED' && !x.name.includes('invitation'),
    ),
  )
  assert.match(data.mode, /QA50ae9ac5da98/)
})
