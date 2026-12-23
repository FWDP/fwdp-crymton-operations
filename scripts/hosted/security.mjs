import { expect } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { context, origin } from '../../playwright.hosted.config.mjs'
import { save } from './report.mjs'

// This mode never saves page content, identity inputs, cookies, traces or screenshots.
export async function security(browser, ask, revision) {
  const seconds = Number(process.env.QA_JWT_SECONDS)
  if (!Number.isInteger(seconds) || seconds < 60 || seconds > 86400) {
    console.log(
      'Set QA_JWT_SECONDS to the actual development access-token lifetime in seconds.',
    )
    throw Error()
  }
  const dir = resolve('.crymton-qa/security', revision)
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const output = resolve(dir, Date.now() + '.json')
  const results = {
    previousPassword: 'PENDING',
    consumedCode: 'PENDING',
    expiredCode: 'PENDING',
    currentLogin: 'PENDING',
    restrictedRoute: 'PENDING',
    keyboard: 'PENDING',
    afterLifetime: 'PENDING',
    logout: 'PENDING',
  }
  const snapshot = () =>
    save(output, {
      revision,
      updatedUTC: new Date().toISOString(),
      operatorReportedLifetimeSeconds: seconds,
      results,
      scope:
        'Private operator supplied historical inputs. Browser outcomes only. No provider error classification.',
    })
  console.log('Sanitized file', output)
  snapshot()
  const c = await browser.newContext({ ...context, acceptDownloads: false })
  const p = await c.newPage()
  p.setDefaultTimeout(20000)
  const here = () => {
    if (new URL(p.url()).origin !== origin) throw Error()
  }
  const click = async (name) => {
    here()
    await p.getByRole('button', { name, exact: true }).click()
  }
  const askHere = async (message) => {
    await p.bringToFront()
    const answer = await ask(
      message +
        ' Enter yes when ready, skip if unavailable, or Ctrl-C to stop.',
    )
    if (answer !== 'yes' && answer !== 'skip') throw Error()
    here()
    return answer === 'yes'
  }
  const identity = async () => {
    here()
    await expect(p.locator('main h1')).toHaveText('Dashboard')
    await expect(p.locator('main header div')).toContainText(
      'QA50ae9ac5da98-Disposable · Requesting Personnel',
    )
  }
  const step = async (key, action) => {
    console.log('Checking', key)
    results[key] = 'INCOMPLETE'
    snapshot()
    const outcome = await action()
    results[key] = outcome || 'PASS'
    snapshot()
  }
  try {
    await p.goto('/')
    if (
      !(await askHere(
        'Complete only Vercel team SSO in this window. Stop at CRYMTON Sign in.',
      ))
    )
      return false
    const login = p.getByRole('button', { name: 'Sign in', exact: true })
    await expect(login).toBeVisible()
    const fill = async (message, field) => {
      while (
        await askHere(
          'QA50ae9ac5da98-Disposable only. ' +
            message +
            ' Fill in Chrome. Do not click submit.',
        )
      ) {
        if (
          await p
            .locator('form')
            .evaluate(
              (form, name) =>
                form.reportValidity() &&
                form.elements
                  .namedItem(name)
                  ?.matches(':valid:not(:placeholder-shown)') &&
                form.elements.namedItem(name).value.length > 0,
              field,
            )
        )
          return true
        console.log('Complete all required fields privately or skip.')
      }
      return false
    }
    for (const [key, description] of [
      [
        'previousPassword',
        'Enter the disposable email and its verified PREVIOUS password once.',
      ],
      [
        'consumedCode',
        'Enter the disposable email, correct code type and a known already-used code still within its original lifetime. Skip if expired.',
      ],
      [
        'expiredCode',
        'Enter the disposable email, correct code type and a known expired, unused code. Skip if unavailable.',
      ],
    ]) {
      await step(key, async () => {
        const password = key === 'previousPassword'
        await p.goto(password ? '/' : '/confirm')
        here()
        if (!(await fill(description, password ? 'password' : 'token')))
          return 'SKIPPED'
        await click(password ? 'Sign in' : 'Continue')
        await p.waitForURL(
          (url) =>
            url.origin === origin &&
            url.pathname === '/' &&
            url.searchParams.get('notice') === 'invalid',
        )
        await expect(p.locator('main [role=alert]')).toContainText(
          'Unable to authenticate',
        )
        await expect(login).toBeVisible()
      })
    }
    await step('currentLogin', async () => {
      await p.goto('/')
      here()
      if (
        !(await fill(
          'Enter the disposable email and CURRENT password.',
          'password',
        ))
      )
        throw Error()
      await click('Sign in')
      await identity()
    })
    const start = Date.now()
    await step('keyboard', async () => {
      await p.setViewportSize({ width: 390, height: 844 })
      const menu = p.getByRole('button', { name: 'Menu', exact: true })
      await menu.focus()
      await p.keyboard.press('Enter')
      await expect(p.getByRole('navigation')).toBeVisible()
      await p.keyboard.press('Enter')
      await expect(p.getByRole('navigation')).toBeHidden()
    })
    await step('restrictedRoute', async () => {
      const r = await p.goto('/accounting')
      here()
      if (r?.status() !== 404) throw Error()
      await p.goto('/')
      await identity()
    })
    await step('afterLifetime', async () => {
      console.log(
        'Keep Chrome, Terminal and the Mac awake. No interaction needed for',
        seconds + 65,
        'seconds.',
      )
      await wait(seconds * 1000 + 65000)
      await p.goto('/')
      here()
      if (await login.isVisible()) return 'REAUTH_REQUIRED'
      await identity()
      if (Date.now() - start < seconds * 1000) throw Error()
      return 'SESSION_CONTINUED'
    })
    if (results.afterLifetime === 'SESSION_CONTINUED') {
      await step('logout', async () => {
        await click('Sign out')
        await expect(login).toBeVisible()
        await p.goto('/dashboard')
        here()
        await expect(login).toBeVisible()
        await expect(p.locator('main header')).toHaveCount(0)
      })
    }
    return Object.values(results).every((x) =>
      ['PASS', 'SESSION_CONTINUED'].includes(x),
    )
  } finally {
    console.log(results)
    await c.close()
  }
}
