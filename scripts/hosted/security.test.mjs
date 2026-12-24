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

import { recoveryPlan } from './security.mjs'
test('targeted recovery never restarts a completed lifetime or replay', () => {
  const nothing = () => false
  assert.deepEqual(recoveryPlan('expiry', nothing), {
    expiry: true,
    continuity: false,
    logout: false,
  })
  assert.deepEqual(
    recoveryPlan('both', (k) => k === 'expiredCode'),
    { expiry: false, continuity: true, logout: true },
  )
  assert.deepEqual(
    recoveryPlan('both', (k) => k === 'afterLifetime'),
    { expiry: true, continuity: false, logout: true },
  )
  assert.deepEqual(
    recoveryPlan('both', () => true),
    { expiry: false, continuity: false, logout: false },
  )
  assert.throws(() => recoveryPlan('reset', nothing))
})

import { evaluate } from './http-check.mjs'
test('empty reads, leaked billing, generic HTTP errors and no-op success cannot qualify', () => {
  const order = {
    reference: 'QA50ae9ac5da98-Materials',
    kind: 'purchase-orders',
  }
  const check = (rows) =>
    evaluate(
      ['projects', 'procurement'],
      rows,
      { status: 204 },
      { status: 400, error: { code: 'P0001' } },
    )
  assert.equal(check([]).filtered, false)
  assert.equal(check([order, { kind: 'billing' }]).filtered, false)
  assert.deepEqual(check([order]), {
    rolePolicy: true,
    filtered: true,
    updateDenied: false,
    collectionRefusal: false,
  })
})

import { sharedDeadline } from './security.mjs'
test('one wait covers both lifetimes and resume excludes completed timers', () => {
  const times = { currentLogin: 1000, unusedMail: 21000 }
  const both = recoveryPlan('both', () => false)
  assert.equal(sharedDeadline(both, times, 3600, 3600), 3686000)
  assert.equal(sharedDeadline(both, times, 7200, 3600), 7266000)
  assert.equal(
    sharedDeadline(
      recoveryPlan('both', (k) => k === 'expiredCode'),
      times,
      3600,
      3600,
    ),
    3666000,
  )
  assert.equal(
    sharedDeadline(
      recoveryPlan('both', () => true),
      {},
      3600,
      3600,
    ),
    0,
  )
  assert.throws(() => sharedDeadline(both, {}, 3600, 3600))
})
