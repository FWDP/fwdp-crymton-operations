import { expect } from '@playwright/test'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { origin, context } from '../../playwright.hosted.config.mjs'
import { save } from './report.mjs'

const account = 'QA50ae9ac5da98-Disposable'
const keys = [
  'recovery',
  'sentAt',
  'codeAccepted',
  'consumedCode',
  'loginA',
  'rotation',
  'previousPassword',
  'currentLogin',
  'keyboard',
  'restrictedRoute',
  'unusedMail',
  'expiredCode',
  'afterLifetime',
  'logout',
]
const negatives = ['consumedCode', 'expiredCode', 'previousPassword']
const observed = 'REFUSED_REVIEW_REQUIRED'
const statuses = [
  'PENDING',
  'INCOMPLETE',
  'PASS',
  'INCONCLUSIVE',
  'UNCHANGED',
  'RECORDED_PRIOR',
  'REAUTH_REQUIRED',
  'UNEXPECTED_ACCEPTANCE',
  observed,
]
const validPeriod = (x) => Number.isInteger(x) && x > 0 && x <= 86400
export function loadLifecycle(dir, revision, jwt, otp) {
  if (
    !validPeriod(jwt) ||
    !validPeriod(otp) ||
    !/^[a-f0-9]{40}$/.test(revision)
  )
    throw Error()
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const file = resolve(dir, 'checkpoint.json')
  const previous = existsSync(file)
    ? JSON.parse(readFileSync(file, 'utf8'))
    : null
  if (
    previous &&
    (previous.revision !== revision ||
      previous.jwt !== jwt ||
      previous.otp !== otp)
  )
    throw Error()
  const results = {},
    times = {}
  for (const key of keys) {
    const status = previous?.results[key] ?? 'PENDING'
    if (!statuses.includes(status)) throw Error()
    results[key] =
      negatives.includes(key) && status === 'PASS' ? 'INCONCLUSIVE' : status
    const t = previous?.times[key]
    if (t !== undefined) {
      if (!Number.isSafeInteger(t) || t < 1 || t > Date.now()) throw Error()
      times[key] = t
    }
  }
  const write = () => {
    const updatedUTC = new Date().toISOString()
    save(file, { revision, jwt, otp, results, times, updatedUTC })
    save(resolve(dir, 'security.json'), {
      revision,
      updatedUTC,
      operatorConfiguredSeconds: { jwt, otp },
      results,
      eventsUTC: Object.fromEntries(
        Object.entries(times).map(([key, t]) => [
          key,
          new Date(t).toISOString(),
        ]),
      ),
      scope:
        'Application observations only. Match refusals, issuance and refresh to private Auth logs. No automatic clearance.',
    })
  }
  const mark = (key, status) => {
    if (
      !keys.includes(key) ||
      !statuses.includes(status) ||
      (negatives.includes(key) && status === 'PASS')
    )
      throw Error()
    results[key] = status
    times[key] = Date.now()
    write()
    console.log(key, status)
  }
  const done = (k) =>
    negatives.includes(k)
      ? results[k] === observed
      : results[k] === 'PASS' ||
        (k === 'rotation' &&
          ['UNCHANGED', 'RECORDED_PRIOR'].includes(results[k]))
  return { results, times, mark, done, write }
}

export function recoveryPlan(mode, done) {
  if (!['expiry', 'session', 'logout', 'both'].includes(mode)) throw Error()
  const continuity =
    ['session', 'both'].includes(mode) && !done('afterLifetime')
  return {
    expiry: ['expiry', 'both'].includes(mode) && !done('expiredCode'),
    continuity,
    logout: mode !== 'expiry' && (continuity || !done('logout')),
  }
}

export function sharedDeadline(plan, times, jwt, otp) {
  const deadline = Math.max(
    plan.continuity ? times.currentLogin + jwt * 1000 + 65000 : 0,
    plan.expiry ? times.unusedMail + otp * 1000 + 65000 : 0,
  )
  if (!Number.isSafeInteger(deadline)) throw Error()
  return deadline
}

export async function security(browser, ask, revision) {
  const mode = process.env.QA_RECOVER
  const finalAuth = mode === 'final'
  if (mode && !finalAuth) recoveryPlan(mode, () => false)
  const jwt = mode ? 3600 : Number(process.env.QA_JWT_SECONDS),
    otp = mode ? 3600 : Number(process.env.QA_OTP_SECONDS)
  const cooldown =
    mode && !finalAuth ? 1 : Number(process.env.QA_RESEND_SECONDS)
  if (!validPeriod(jwt) || !validPeriod(otp) || !validPeriod(cooldown)) {
    console.log(
      'Set QA_RESEND_SECONDS, QA_JWT_SECONDS and QA_OTP_SECONDS to the real development resend interval, JWT and email OTP lifetimes in seconds.',
    )
    throw Error()
  }
  console.log(
    'Use one Terminal only. Negative results always require private provider review, even on exit 0.',
  )
  const dir = resolve(
    finalAuth
      ? '.crymton-qa/final-auth'
      : mode
        ? '.crymton-qa/recovery'
        : '.crymton-qa/lifecycle',
    revision,
  )
  const { results, times, done, mark, write } = loadLifecycle(
    dir,
    revision,
    jwt,
    otp,
  )
  write()
  console.log('Only share the inspected', resolve(dir, 'security.json'))
  console.log(results)
  if (Object.values(results).includes('UNEXPECTED_ACCEPTANCE')) {
    console.log(
      'Stop. Investigate unexpected acceptance before any further attempts.',
    )
    return false
  }
  const finished =
    done('logout') && done('afterLifetime') && done('expiredCode')
  const retryReplay =
    finished &&
    results.consumedCode === 'INCONCLUSIVE' &&
    process.env.QA_REVISIT_REPLAY === '1'
  const revisit =
    finished &&
    results.rotation === 'UNCHANGED' &&
    process.env.QA_REVISIT_PRIOR === '1'
  if (
    finished &&
    !revisit &&
    !retryReplay &&
    !['PENDING', 'INCOMPLETE'].includes(results.consumedCode) &&
    results.previousPassword !== 'INCOMPLETE' &&
    results.previousPassword !== 'PENDING' &&
    done('rotation')
  )
    return keys.every(done)
  const contexts = []
  let email
  function here(p) {
    if (new URL(p.url()).origin !== origin) throw Error()
  }
  async function go(p, path) {
    const response = await p.goto(path)
    here(p)
    if (response?.status() !== 200) throw Error()
  }
  async function prompt(p, message) {
    await p.bringToFront()
    const answer = await ask(
      message +
        ' Do not click any CRYMTON button. Return to Terminal and type yes when ready, or stop to pause.',
    )
    if (answer !== 'yes') throw Error()
    here(p)
  }
  const button = (p, name) => p.getByRole('button', { name, exact: true })
  async function click(p, name) {
    here(p)
    await button(p, name).click()
  }
  async function open(label) {
    const c = await browser.newContext({ ...context, acceptDownloads: false })
    contexts.push(c)
    const p = await c.newPage()
    p.setDefaultTimeout(20000)
    await p.goto('/', { waitUntil: 'domcontentloaded', timeout: 60000 })
    await prompt(
      p,
      label +
        ' window: complete Vercel team SSO manually. Stop at CRYMTON Sign in.',
    )
    await expect(button(p, 'Sign in')).toBeVisible()
    return p
  }
  async function identity(p) {
    await expect(p.locator('main h1')).toHaveText('Dashboard', {
      timeout: 20000,
    })
    here(p)
    const last = (await p.locator('main header div').innerText())
      .trim()
      .split('\n')
      .at(-1)
    if (last !== account + ' · Requesting Personnel') throw Error()
  }
  async function logout(p) {
    await click(p, 'Sign out')
    await expect(button(p, 'Sign in')).toBeVisible()
    await go(p, '/dashboard')
    await expect(button(p, 'Sign in')).toBeVisible()
    await expect(p.locator('main header')).toHaveCount(0)
  }
  // Only the controlled mailbox is held in memory. Passwords and OTPs stay in Chrome.
  async function prepare(p, label, field) {
    here(p)
    const address = p.locator('input[name=email]')
    if (await address.count()) {
      if (email) await address.fill(email)
      else
        console.log(
          'Enter only the verified mailbox for ' +
            account +
            ' in Chrome. Check it against the original invitation.',
        )
    }
    if (field === 'token')
      await p.locator('select[name=type]').selectOption('recovery')
    for (;;) {
      await prompt(p, label)
      if (
        !(await p
          .locator('main form')
          .evaluate(
            (f, k) =>
              f.reportValidity() &&
              f.elements.namedItem(k)?.value.trim().length > 0 &&
              (k !== 'token' ||
                f.elements.namedItem('type').value === 'recovery'),
            field,
          ))
      ) {
        console.log(
          'Complete required fields and check the code type. Nothing submitted.',
        )
        continue
      }
      if (await address.count()) {
        const entered = (await address.inputValue()).trim()
        if (email && entered !== email) throw Error()
        email = entered
      }
      return
    }
  }
  async function request(p, key) {
    if (results[key] !== 'PENDING') {
      const choice = await ask(
        'An email may already exist. Type use to use that same received code, or replace only after checking the inbox, cooldown and confirming a replacement is needed. Anything else pauses.',
      )
      if (choice === 'use') {
        if (
          key === 'recovery' &&
          (results.codeAccepted === 'INCOMPLETE' ||
            Date.now() >= times.sentAt + otp * 1000)
        ) {
          console.log(
            'This code may be consumed or expired. Check Auth logs. Resume with replace only if needed.',
          )
          throw Error()
        }
        if (key === 'recovery' && times.sentAt) results.sentAt = 'PASS'
        if (results[key] !== 'PASS') mark(key, 'PASS')
        return
      }
      if (choice !== 'replace') throw Error()
      if (key === 'recovery') mark('codeAccepted', 'PENDING')
    }
    if (!email) throw Error()
    await until(
      Math.max(times.recovery || 0, times.unusedMail || 0) +
        cooldown * 1000 +
        1000,
      'Configured resend cooldown',
    )
    await go(p, '/')
    await p.locator('input[name=password]').fill('')
    await prepare(
      p,
      'Confirm the disposable mailbox. Authorize ONE recovery email for ' +
        key +
        '. Leave Password empty.',
      'email',
    )
    if (!(await p.locator('[name=password]').evaluate((e) => !e.value)))
      throw Error()
    if (finalAuth) {
      const consent = key === 'recovery' ? 'send-first' : 'send-second'
      if (
        (await ask(
          'Type ' +
            consent +
            ' to authorize ONE controlled recovery email now. Anything else pauses.',
        )) !== consent
      )
        throw Error()
      here(p)
      if (
        (await p.locator('[name=email]').inputValue()).trim() !== email ||
        (await p.locator('[name=password]').inputValue())
      )
        throw Error()
    }
    if (key === 'recovery') mark('sentAt', 'INCOMPLETE')
    mark(key, 'INCOMPLETE')
    await click(p, 'Send reset code')
    await expect(p.locator('main p[role=status]')).toContainText(
      'check your email',
    )
    if (key === 'recovery') results.sentAt = 'PASS'
    await prompt(
      p,
      'Check the controlled inbox. Confirm receipt of this NEW message. Keep it private. Do not follow links or use the code yet.',
    )
    mark(key, 'PASS')
  }
  async function recover(p) {
    await request(p, 'recovery')
    await go(p, '/confirm')
    await prepare(
      p,
      'Enter the NEW recovery code in Chrome. Password reset is selected. Keep this exact message for the replay check.',
      'token',
    )
    mark('codeAccepted', 'INCOMPLETE')
    await click(p, 'Continue')
    await expect(button(p, 'Save password')).toBeVisible({ timeout: 20000 })
    // Verifying a recovery code creates a session. Leave the password form untouched.
    await go(p, '/')
    await identity(p)
  }
  async function change(p) {
    const key = 'rotation'
    await identity(p)
    await go(p, '/password')
    await prepare(
      p,
      'ONLY because you selected rotate: enter a new distinct password B (12+ characters) in Chrome. Save A and B privately. Confirm once to change it.',
      'password',
    )
    mark(key, 'INCOMPLETE')
    await click(p, 'Save password')
    await identity(p)
  }
  async function login(p, which) {
    await go(p, '/')
    await prepare(
      p,
      'Fill saved password ' +
        which +
        ' for the disposable account. Confirm the email too.',
      'password',
    )
    await click(p, 'Sign in')
    await identity(p)
  }
  async function negative(p, key, label) {
    if (done(key)) return
    const code = key !== 'previousPassword'
    if (results[key] === 'INCOMPLETE' || results[key] === 'INCONCLUSIVE') {
      console.log(
        'Prior attempt interrupted. Review the corresponding provider event first. No automatic retry.',
      )
      if (
        (await ask(
          'Type retry only if safe to submit once again. Otherwise type defer.',
        )) !== 'retry'
      ) {
        mark(key, 'INCONCLUSIVE')
        return
      }
    }
    await go(p, code ? '/confirm' : '/')
    await prepare(p, label, code ? 'token' : 'password')
    if (key === 'consumedCode' && Date.now() >= times.sentAt + otp * 1000) {
      mark(key, 'INCONCLUSIVE')
      return
    }
    mark(key, 'INCOMPLETE')
    const response = p
      .waitForResponse(
        (r) =>
          r.request().method() === 'POST' && new URL(r.url()).origin === origin,
        { timeout: 30000 },
      )
      .then(
        (r) => r.status(),
        () => null,
      )
    await click(p, code ? 'Continue' : 'Sign in')
    const status = await response
    console.log(
      key,
      'Preview POST status',
      status ?? 'unobserved',
      new Date().toISOString(),
    )
    if (mode)
      save(resolve(dir, 'preview-post-' + Date.now() + '.json'), {
        revision,
        utc: new Date().toISOString(),
        key,
        previewHttpStatus: status,
      })
    if (!status || status >= 400) throw Error()
    await p.waitForURL(
      (url) =>
        url.origin === origin &&
        (url.searchParams.has('notice') ||
          url.pathname === '/password' ||
          url.pathname === '/'),
      { timeout: 20000 },
    )
    await expect(
      p
        .locator('main [role=alert], main header, button[value=password]')
        .first(),
    ).toBeVisible({ timeout: 20000 })
    here(p)
    if (await p.locator('main header,button[value=password]').count()) {
      mark(key, 'UNEXPECTED_ACCEPTANCE')
      throw Error()
    }
    if (new URL(p.url()).searchParams.get('notice') !== 'invalid') throw Error()
    await expect(p.locator('main [role=alert]')).toContainText(
      'Unable to authenticate',
    )
    await expect(button(p, 'Sign in')).toBeVisible()
    if (key === 'consumedCode' && Date.now() >= times.sentAt + otp * 1000)
      mark(key, 'INCONCLUSIVE')
    else mark(key, observed)
  }
  async function until(deadline, label) {
    const delay = deadline - Date.now()
    if (delay > 0) {
      console.log(
        label,
        'until',
        new Date(deadline).toLocaleString(),
        '. Keep Mac awake and leave both windows untouched.',
      )
      await wait(delay)
    }
  }
  try {
    if (finalAuth) {
      const plan = recoveryPlan('both', done)
      if (!plan.expiry && !plan.logout)
        return done('previousPassword') && done('consumedCode')
      const p = await open('Primary')
      if (!done('previousPassword') || !done('consumedCode')) {
        await login(p, 'B (current)')
        await logout(p)
        await negative(
          p,
          'previousPassword',
          'Enter verified FORMER A once. Never guess.',
        )
        if (!done('previousPassword')) return false
        if (!done('codeAccepted')) {
          await recover(p)
          mark('codeAccepted', 'PASS')
          await logout(p)
        }
        await negative(
          p,
          'consumedCode',
          'Immediately re-enter the exact FIRST fresh code just accepted.',
        )
        if (!done('consumedCode')) return false
      }
      // Verify the mailbox after any resume. Both windows stay independent.
      const q = plan.expiry ? await open('Fresh expiry') : null
      if (plan.expiry && !done('unusedMail')) {
        if (!email) {
          await login(p, 'B (current)')
          await logout(p)
        }
        await until(
          Math.max(times.recovery || 0, times.unusedMail || 0) +
            cooldown * 1000 +
            1000,
          'Resend cooldown',
        )
      }
      if (plan.logout || !email) {
        await login(p, 'B (current)')
        if (plan.continuity) mark('currentLogin', 'PASS')
        if (!plan.logout) await logout(p)
      }
      if (plan.expiry && !done('unusedMail')) await request(q, 'unusedMail')
      await until(
        sharedDeadline(plan, times, jwt, otp),
        'Combined expiry and continuity',
      )
      async function checkSession() {
        if (!plan.logout) return true
        if (plan.continuity) {
          await go(p, '/')
          if (await button(p, 'Sign in').isVisible()) {
            mark('afterLifetime', 'REAUTH_REQUIRED')
            return false
          }
          await identity(p)
          mark('afterLifetime', 'PASS')
        }
        await logout(p)
        mark('logout', 'PASS')
        return true
      }
      async function checkExpiry() {
        if (!plan.expiry) return true
        await negative(
          q,
          'expiredCode',
          'Enter ONLY the fresh SECOND unused code from this run. Confirm no use or replacement.',
        )
        return done('expiredCode')
      }
      const outcomes = await Promise.allSettled([checkSession(), checkExpiry()])
      return outcomes.every((r) => r.status === 'fulfilled' && r.value)
    }
    if (mode) {
      const plan = recoveryPlan(mode, done)
      if (!plan.expiry && !plan.logout) return true
      const source = JSON.parse(
        readFileSync(
          new URL(
            '../../docs/qa/evidence/security/65b59c4.json',
            import.meta.url,
          ),
          'utf8',
        ),
      )
      if (
        source.revision !== '65b59c40c98799945664a21e921c0ad62b145190' ||
        source.results.unusedMail !== 'PASS' ||
        !(
          Date.now() >=
          Date.parse(source.eventsUTC.unusedMail) + otp * 1000 + 65000
        )
      )
        throw Error()
      const primary = await open('Recovery')
      await login(primary, 'B (current)')
      if (!done('currentLogin')) mark('currentLogin', 'PASS')
      save(resolve(dir, 'session-' + Date.now() + '.json'), {
        revision,
        mode,
        startedUTC: new Date().toISOString(),
      })
      const deadline = Date.now() + jwt * 1000 + 65000
      // An interrupted expiry assertion must never discard the timed session.
      async function continuity() {
        if (plan.continuity) {
          await until(deadline, 'Session lifetime')
          await go(primary, '/')
          if (await button(primary, 'Sign in').isVisible()) {
            mark('afterLifetime', 'REAUTH_REQUIRED')
            return false
          }
          await identity(primary)
          mark('afterLifetime', 'PASS')
        }
        await logout(primary)
        if (plan.logout) mark('logout', 'PASS')
        return true
      }
      async function expiry() {
        if (!plan.expiry) return true
        const q = plan.continuity ? await open('Expiry') : primary
        await negative(
          q,
          'expiredCode',
          'Only after checking logs and ruling out acceptance and replacement, enter the ORIGINAL SECOND unused code from 23 December. No new email.',
        )
        return done('expiredCode')
      }
      if (!plan.continuity) {
        await continuity()
        return await expiry()
      }
      const outcomes = await Promise.allSettled([continuity(), expiry()])
      return outcomes.every((r) => r.status === 'fulfilled' && r.value)
    }
    const p = await open('Primary')
    if (!done('rotation') || revisit) {
      if (results.rotation === 'INCOMPLETE') {
        console.log(
          'Interrupted change. No reset or change will be retried. Verify B once only if the change was confirmed.',
        )
        if (
          (await ask(
            'Type changed only if B was saved. Otherwise stop for private review.',
          )) !== 'changed'
        )
          throw Error()
        await login(p, 'B')
        mark('rotation', 'PASS')
      } else {
        await login(p, 'A (the remembered CURRENT password)')
        if (!done('loginA')) mark('loginA', 'PASS')
        const choice = await ask(
          'Keep current password A? Press Enter or type keep to leave it unchanged and mark uncertain prior evidence inconclusive. Type known ONLY for a verified prior password from a trusted record. Type rotate ONLY to authorize one change from verified A to new B for this disposable account.',
        )
        if (revisit && ['rotate', 'known'].includes(choice))
          mark('previousPassword', 'PENDING')
        if (choice === 'rotate') {
          await change(p)
          await logout(p)
          await login(p, 'B')
          mark('rotation', 'PASS')
        } else if (choice === 'known') mark('rotation', 'RECORDED_PRIOR')
        else if (choice === 'keep' || choice === '')
          mark('rotation', 'UNCHANGED')
        else throw Error()
      }
      await logout(p)
    }
    const current = results.rotation === 'PASS' ? 'B' : 'A (unchanged)'
    if (
      !email &&
      ((!done('previousPassword') &&
        results.rotation !== 'UNCHANGED' &&
        results.previousPassword !== 'INCONCLUSIVE') ||
        !done('consumedCode') ||
        done('afterLifetime'))
    ) {
      await login(p, current)
      await logout(p)
    }
    if (results.rotation === 'UNCHANGED') {
      if (results.previousPassword === 'PENDING')
        mark('previousPassword', 'INCONCLUSIVE')
    } else if (results.previousPassword !== 'INCONCLUSIVE') {
      await negative(
        p,
        'previousPassword',
        results.rotation === 'PASS'
          ? 'Use the exact saved password A that succeeded earlier, never B.'
          : 'Use the documented PRIOR password only, never the current password or a guess.',
      )
    }
    if (retryReplay) {
      if (
        (await ask(
          'Type fresh to repeat ONLY the missed replay with a fresh email. Keep the old messages private and separate.',
        )) !== 'fresh'
      )
        throw Error()
      results.recovery = 'PENDING'
      results.codeAccepted = 'PENDING'
      mark('consumedCode', 'PENDING')
    }
    if (!done('consumedCode') && results.consumedCode !== 'INCONCLUSIVE') {
      if (!done('codeAccepted')) {
        await recover(p)
        mark('codeAccepted', 'PASS')
        await logout(p)
      }
      if (Date.now() >= times.sentAt + otp * 1000)
        mark('consumedCode', 'INCONCLUSIVE')
      else
        await negative(
          p,
          'consumedCode',
          'Re-enter the EXACT code accepted from the FIRST message now. No new code.',
        )
    }
    if (finished) {
      await login(p, current)
      await logout(p)
      return keys.every(done)
    }
    let deadline
    if (!done('afterLifetime') || !done('logout')) {
      if (!done('currentLogin')) mark('currentLogin', 'INCOMPLETE')
      await login(p, current)
      deadline = Date.now() + jwt * 1000 + 65000
      if (!done('currentLogin')) mark('currentLogin', 'PASS')
      if (!done('keyboard')) {
        await p.setViewportSize({ width: 390, height: 844 })
        await button(p, 'Menu').focus()
        await p.keyboard.press('Enter')
        await expect(p.getByRole('navigation')).toBeVisible()
        await p.keyboard.press('Enter')
        await expect(p.getByRole('navigation')).toBeHidden()
        mark('keyboard', 'PASS')
      }
      if (!done('restrictedRoute')) {
        if ((await p.goto('/accounting'))?.status() !== 404) throw Error()
        here(p)
        await go(p, '/')
        await identity(p)
        mark('restrictedRoute', 'PASS')
      }
    }
    if (!done('expiredCode')) {
      const q = deadline ? await open('Expiry (separate signed-out)') : p
      if (!done('unusedMail')) {
        await request(q, 'unusedMail')
      }
      await until(times.unusedMail + otp * 1000 + 65000, 'Unused code expiry')
      await negative(
        q,
        'expiredCode',
        'Enter the SECOND, unused recovery code now. Confirm no other code or replacement was requested.',
      )
    }
    if (!done('afterLifetime')) {
      await until(deadline, 'Session lifetime')
      await go(p, '/')
      if (await button(p, 'Sign in').isVisible()) {
        mark('afterLifetime', 'REAUTH_REQUIRED')
        return false
      }
      await identity(p)
      mark('afterLifetime', 'PASS')
    }
    if (!done('logout')) {
      await logout(p)
      mark('logout', 'PASS')
    }
    console.log(
      'Check provider logs. Generic refusals and continuity alone cannot establish provider reasons or token renewal.',
    )
    return keys.every(done)
  } finally {
    console.log(results)
    await Promise.allSettled(contexts.map((c) => c.close()))
  }
}
