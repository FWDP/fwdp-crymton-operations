import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { loadLifecycle } from './security.mjs'

function fixture(t) {
  const path = mkdtempSync(join(tmpdir(), 'lifecycle-'))
  t.after(() => rmSync(path, { recursive: true, force: true }))
  const open = (sha = 'a'.repeat(40), jwt = 3600, otp = 900) =>
    loadLifecycle(path, sha, jwt, otp)
  return { path, open }
}
test('resume only same revision and lifetimes, preserve completed observations', (t) => {
  const { open } = fixture(t)
  const first = open()
  first.mark('currentLogin', 'PASS')
  first.mark('previousPassword', 'INCONCLUSIVE')
  first.mark('expiredCode', 'INCOMPLETE')
  first.mark('consumedCode', 'REFUSED_REVIEW_REQUIRED')
  const next = open()
  assert.deepEqual(next.times, first.times)
  assert.equal(next.done('currentLogin'), true)
  assert.equal(next.done('previousPassword'), false)
  assert.equal(next.done('expiredCode'), false)
  assert.equal(next.done('consumedCode'), true)
  assert.notEqual(next.results.consumedCode, 'PASS')
  assert.throws(() => open('b'.repeat(40)))
  assert.throws(() => open(undefined, 3601))
  assert.throws(() => open(undefined, 3600, 901))
})
test('no legacy negative PASS or incidental properties in report', (t) => {
  const { path, open } = fixture(t)
  open().write()
  const file = join(path, 'checkpoint.json')
  const checkpoint = JSON.parse(readFileSync(file))
  checkpoint.results.address = 'sensitive'
  checkpoint.results.previousPassword = 'PASS'
  writeFileSync(file, JSON.stringify(checkpoint))
  const state = open()
  assert.equal(state.done('previousPassword'), false)
  state.write()
  assert.doesNotMatch(
    readFileSync(join(path, 'security.json'), 'utf8'),
    /sensitive|previousPassword": "PASS/,
  )
})
test('invalid settings and status text fail closed', (t) => {
  const { open } = fixture(t)
  assert.throws(() => open('bad'))
  for (const invalid of [0, NaN, -1, 1.2, 86401])
    assert.throws(() => open(undefined, invalid))
  const state = open()
  assert.throws(() => state.mark('currentLogin', 'private'))
  assert.throws(() => state.mark('private', 'PASS'))
})
