import { writeFile } from 'node:fs/promises'
declare global {
  interface Window {
    axe: typeof import('axe-core')
  }
}
import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
test('protected workspace and excluded modules', async ({ page, request }) => {
  for (const route of [
    'inventory',
    'maintenance',
    'vehicles',
    'equipment',
    'sales',
    'demo',
  ]) {
    expect((await request.get('/' + route)).status()).toBe(404)
  }
  for (const width of [390, 820, 1440]) {
    await page.setViewportSize({ width, height: 880 })
    await page.goto('/billing')
    await expect(
      page.getByRole('heading', { name: 'Operations workspace' }),
    ).toBeVisible()
    await expect(page.getByText(/Demo Center|practice mode/i)).toHaveCount(0)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width)
  }
})
test('fixture sign in, create customer, rename, export, logout', async ({
  page,
}) => {
  test.skip(
    process.env.LOCAL_PROTOCOL_FIXTURE !== '1',
    'Requires isolated local Supabase fixture',
  )
  await page.goto('/')
  await page.getByLabel('Email', { exact: true }).fill('admin@example.invalid')
  await page.getByLabel('Password', { exact: true }).fill('fixture')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await page
    .getByRole('link', { name: 'Customers', exact: true })
    .first()
    .click()
  await page.getByText('New record').click()
  await page.getByLabel('Reference', { exact: true }).fill(crypto.randomUUID())
  await page.getByLabel('Company name').fill('Test customer')
  await page.getByText('Save record').click()
  await page
    .getByRole('link', { name: /Test customer/ })
    .first()
    .click()
  await page.getByRole('button', { name: 'Edit' }).click()
  await page.getByLabel('Company name').fill('Updated customer')
  await page.getByText('Save record').click()
  await expect(
    page.getByRole('heading', { name: 'Updated customer' }),
  ).toBeVisible()
  await page.getByRole('link', { name: 'Reports', exact: true }).first().click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Excel' }).click()
  expect((await download).suggestedFilename()).toMatch(/xlsx$/)
  await page.getByText('Sign out').click()
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()
})
test('isolated project, budget submission and accounting navigation', async ({
  page,
}) => {
  test.skip(
    process.env.LOCAL_PROTOCOL_FIXTURE !== '1',
    'Requires isolated local Supabase fixture',
  )
  await page.goto('/')
  await page.getByLabel('Email', { exact: true }).fill('admin@example.invalid')
  await page.getByLabel('Password', { exact: true }).fill('fixture')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
  const start = async (route: string) => {
    await page.goto('/' + route)
    await page.getByText('New record').click()
    await page
      .getByLabel('Reference', { exact: true })
      .fill(crypto.randomUUID())
  }
  const save = async (title: string) => {
    await page.getByRole('button', { name: 'Save record' }).click()
    await expect(
      page.getByRole('link', { name: new RegExp(title) }).first(),
    ).toBeVisible()
  }
  await start('clients')
  await page.getByLabel('Company name').fill('Construction client')
  await save('Construction client')
  await start('projects')
  await page.getByLabel('Name or purpose').fill('Installation team')
  await page
    .getByLabel('Customers', { exact: false })
    .selectOption({ index: 1 })
  await page.getByLabel('Target completion').fill('2099-01-01')
  await page.getByLabel('Physical progress').fill('25')
  await page.getByLabel('Contract value').fill('25000.00')
  await save('Installation team')
  await page
    .getByRole('link', { name: /Installation team/ })
    .first()
    .click()
  await page.getByText('Record site progress').click()
  await page.getByLabel('Work stage').selectOption('On hold')
  await page.getByLabel('Site update').fill('Waiting for access')
  await page.getByRole('button', { name: 'Post update' }).click()
  await expect(page.getByText('On hold', { exact: true }).first()).toBeVisible()
  await start('budgets')
  await page.getByLabel('Name or purpose').fill('Transport claim')
  await page.getByLabel('All Projects').selectOption({ index: 1 })
  await page.getByLabel('Due or required date').fill('2099-01-01')
  await page.getByLabel('Expense category').fill('Taxi')
  await page.getByLabel('Amount (PHP)').fill('800.33')
  await save('Transport claim')
  await page
    .getByRole('link', { name: /Transport claim/ })
    .first()
    .click()
  await page.getByRole('button', { name: 'submit', exact: true }).click()
  await expect(
    page.getByText('Submitted', { exact: true }).first(),
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'approve', exact: true }),
  ).toHaveCount(0)
  await page.goto('/accounting')
  await expect(page.getByText(/Requested.*800.33/).first()).toBeVisible()
})
test('no signup, invalid password and unavailable recovery never claim success', async ({
  page,
  request,
}) => {
  test.skip(
    process.env.LOCAL_PROTOCOL_FIXTURE !== '1',
    'Requires local fixture',
  )
  expect((await request.get('/api/notifications')).status()).toBe(401)
  await page.goto('/')
  await expect(
    page.getByRole('button', { name: /register|sign up/i }),
  ).toHaveCount(0)
  await page.getByLabel('Email', { exact: true }).fill('admin@example.invalid')
  await page.getByLabel('Password', { exact: true }).fill('wrong')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByText(/Unable to authenticate/)).toBeVisible()
  await page.getByLabel('Email', { exact: true }).fill('admin@example.invalid')
  await page.getByText('Send reset code').click()
  await expect(page.getByText(/Recovery is unavailable/)).toBeVisible()
})
for (const kind of ['invite', 'recovery']) {
  test(
    kind + ' code leads to password setup with an HTTP-only session',
    async ({ page, context }) => {
      test.skip(
        process.env.LOCAL_PROTOCOL_FIXTURE !== '1',
        'Requires local fixture',
      )
      await page.goto('/confirm')
      await page
        .getByLabel('Email', { exact: true })
        .fill('admin@example.invalid')
      await page.getByLabel('Code type').selectOption(kind)
      await page.getByLabel('Confirmation code').fill('123456')
      await page.getByRole('button', { name: 'Continue' }).click()
      await page.getByLabel('New password').fill('fixture-only-change')
      await page.getByRole('button', { name: 'Save password' }).click()
      await expect(
        page.getByRole('heading', { name: 'Dashboard' }),
      ).toBeVisible()
      const cookies = (await context.cookies()).filter((c) =>
        c.name.includes('auth-token'),
      )
      expect(cookies.length).toBeGreaterThan(0)
      expect(cookies.every((c) => c.httpOnly && c.sameSite === 'Lax')).toBe(
        true,
      )
      for (const width of [390, 820, 1440]) {
        await page.setViewportSize({ width, height: 850 })
        await expect(
          page.getByRole('heading', { name: /Administrator · Tasks/ }),
        ).toBeVisible()
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width)
      }
      await page.goto('/help')
      await page.getByRole('button', { name: 'Next', exact: true }).click()
      await expect(page.getByText(/Read-only walkthrough · 2/)).toBeVisible()
    },
  )
}

for (const [login, denied] of [
  [
    'buyer',
    ['users', 'settings', 'billing', 'accounting', 'budgets', 'collections'],
  ],
  ['finance', ['users', 'settings', 'purchase-requests', 'suppliers']],
  ['disabled', ['users', 'projects', 'billing', 'password']],
] as const) {
  test('server denies restricted routes for ' + login, async ({ page }) => {
    test.skip(
      process.env.LOCAL_PROTOCOL_FIXTURE !== '1',
      'Requires local fixture',
    )
    await page.goto('/')
    await page
      .getByLabel('Email', { exact: true })
      .fill(login + '@example.invalid')
    await page.getByLabel('Password', { exact: true }).fill('fixture')
    await page.getByRole('button', { name: 'Sign in' }).click()
    const disabled = login === 'disabled'
    await expect(
      disabled
        ? page.getByText('No active workspace access.')
        : page.getByRole('heading', { name: 'Dashboard' }),
    ).toBeVisible()
    for (const route of denied) {
      const response = await page.goto('/' + route)
      if (disabled)
        await expect(
          page.getByText('No active workspace access.'),
        ).toBeVisible()
      else expect(response?.status()).toBe(404)
    }
    if (!disabled) {
      expect((await page.goto('/purchase-orders'))?.status()).toBe(200)
      await expect(
        page.getByRole('button', { name: 'New record' }),
      ).toHaveCount(login === 'buyer' ? 1 : 0)
    }
    await page.goto('/')
    await page.getByText('Sign out').click()
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()
    await page.goto('/users')
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()
  })
}

import type { Page } from '@playwright/test'
import write from 'write-excel-file/node'
import { readSheet } from 'read-excel-file/node'

async function signIn(p: Page, name: string) {
  await p.goto('/')
  await p.getByLabel('Email', { exact: true }).fill(name + '@example.invalid')
  await p.getByLabel('Password', { exact: true }).fill('fixture')
  await p.getByRole('button', { name: 'Sign in' }).click()
  await expect(p.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
}
for (const [name, allowed, denied] of [
  ['management', 'accounting', 'users'],
  ['site', 'purchase-requests', 'accounting'],
  ['staff', 'budgets', 'purchase-orders'],
]) {
  test('direct access and forbidden API for ' + name, async ({ page }) => {
    test.skip(process.env.LOCAL_PROTOCOL_FIXTURE !== '1')
    await signIn(page, name)
    expect((await page.goto('/' + allowed))?.status()).toBe(200)
    for (const route of new Set(['settings', 'users', denied]))
      expect((await page.goto('/' + route))?.status()).toBe(404)
    expect(
      (
        await page.request.post('/api/evidence', {
          headers: { origin: 'https://example.invalid' },
          data: 'bad',
        })
      ).status(),
    ).toBe(403)
    await page.goto('/help')
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await expect(page.getByText(/Read-only walkthrough · 2/)).toBeVisible()
  })
}

test('six-role project lifecycle, private evidence, reconciliation and Excel', async ({
  page,
  browser,
  baseURL,
}) => {
  test.skip(process.env.LOCAL_PROTOCOL_FIXTURE !== '1')
  test.setTimeout(180000)
  page.setDefaultTimeout(8000)
  const admin = page
  const other = async (name: string) => {
    const p = await browser.newPage({ baseURL })
    p.setDefaultTimeout(8000)
    await signIn(p, name)
    return p
  }
  const scans: Record<string, unknown> = {}
  const shot = async (p: Page, key: string) => {
    const phase = process.env.UI_CAPTURE
    if (!['before', 'after'].includes(phase || '')) return
    expect(new URL(p.url()).hostname).toBe('127.0.0.1')
    await p.evaluate(() => document.fonts.ready)
    await p.screenshot({
      path: 'docs/qa/evidence/ui/' + phase + '/' + key + '.png',
      animations: 'disabled',
    })
    if (phase === 'after' && key !== 'loading') {
      if (!(await p.evaluate(() => Boolean(window.axe))))
        await p.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' })
      scans[key] = await p.evaluate(async () => {
        const scan = await window.axe.run({
          runOnly: {
            type: 'tag',
            values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
          },
        })
        return {
          width: innerWidth,
          overflow: document.documentElement.scrollWidth - innerWidth,
          checks: scan.passes.length,
          review: scan.incomplete.map((r) => r.id),
          violations: scan.violations.map((r) => ({
            rule: r.id,
            nodes: r.nodes.map((n) => n.target),
          })),
        }
      })
      await writeFile(
        'docs/qa/evidence/ui/after/accessibility.json',
        JSON.stringify(scans, null, 2),
      )
    }
  }
  const phone = async (p: Page, key: string) => {
    if (process.env.UI_CAPTURE !== 'after') return
    const viewport = p.viewportSize()!
    await p.setViewportSize({ width: 390, height: 844 })
    await shot(p, key + '-390')
    await p.setViewportSize(viewport)
  }
  await admin.goto('/')
  await phone(admin, 'login')
  await shot(admin, 'login')
  await signIn(admin, 'admin')
  await expect(admin.getByRole('button', { name: 'New record' })).toHaveCount(0)
  const click = (p: Page, name: string) =>
    p.getByRole('button', { name, exact: true }).click()
  const create = async (
    p: Page,
    kind: string,
    ref: string,
    values: Record<string, string> = {},
  ) => {
    await p.goto('/' + kind)
    await click(p, 'New record')
    const form = p.locator('form').filter({ hasText: 'Save record' })
    for (const [key, value] of Object.entries({
      reference: ref,
      name: ref,
      ...values,
    })) {
      const field = form.locator('[name="' + key + '"]')
      if (value.startsWith('#')) {
        const opt = field
          .locator('option')
          .filter({ hasText: value.slice(1) })
          .first()
        await field.selectOption(
          (await opt.getAttribute('value', { timeout: 4000 }))!,
        )
      } else await field.fill(value)
    }
    if (kind === 'projects') {
      await shot(p, 'creation')
      await phone(p, 'creation')
    }
    if (kind === 'clients' && process.env.UI_CAPTURE) {
      await p.route('**/clients', async (route) => {
        if (route.request().method() === 'POST')
          await new Promise((resolve) => setTimeout(resolve, 1400))
        await route.continue()
      })
    }
    if (
      kind === 'purchase-orders' ||
      kind === 'expenses' ||
      kind === 'returns'
    ) {
      const key = kind === 'purchase-orders' ? 'quantity' : 'amount'
      const amount = form.locator('[name=' + key + ']')
      await amount.fill(
        String(Number(values[key]) + (kind === 'expenses' ? 2001 : 1)),
      )
      await click(p, 'Save record')
      await expect(form.getByRole('alert')).toContainText(
        kind === 'purchase-orders'
          ? 'exceeds the approved'
          : 'exceed the released',
      )
      await expect(form.locator('[name=reference]')).toHaveValue(ref)
      await amount.fill(values[key])
    }
    await click(p, 'Save record')
    if (kind === 'clients' && process.env.UI_CAPTURE) {
      await expect(p.locator('[aria-busy=true] button')).toBeDisabled()
      await shot(p, 'loading')
    }
    const link = p.getByRole('link', { name: ref }).first()
    await expect(link, ref).toBeVisible()
    if (kind === 'clients') {
      await expect(p.getByRole('status')).toContainText(
        'Record saved successfully.',
      )
      await shot(p, 'success')
      await click(p, 'Dismiss notification')
    }
    const url = (await link.getAttribute('href'))!
    await p.goto(url)
    return url
  }
  const act = async (p: Page, op: string) => {
    await click(p, op)
    await expect(p.getByRole('button', { name: op, exact: true })).toHaveCount(
      0,
    )
  }
  await admin.goto('/users')
  await shot(admin, 'users')
  await phone(admin, 'users')
  await admin.getByPlaceholder('Full name').fill('QA invitation')
  await admin.getByPlaceholder('Email').fill('invited@example.invalid')
  await click(admin, 'invite')
  await expect(
    admin.getByText(/QA invitation · Requesting Personnel/),
  ).toBeVisible()
  const invited = admin.locator('details').filter({ hasText: 'QA invitation' })
  await invited.locator('summary').click()
  await invited.locator('select[name=role]').selectOption('Project Staff')
  await invited.getByText('Update profile').click()
  await expect(invited.locator('summary')).toContainText('Project Staff')
  await create(admin, 'clients', 'QA-Customer')
  await create(admin, 'subcontractors', 'QA-Installer')
  const project = await create(admin, 'projects', 'QA-Orchid', {
    party: '#QA-Customer',
    due: '2099-01-01',
    progress: '15',
    amount: '350000',
  })
  const site = await other('site')
  expect((await site.goto(project))?.status()).toBe(404)
  await shot(site, 'denied')
  await admin.goto('/users')
  for (const name of ['site', 'buyer', 'finance', 'staff']) {
    const panel = admin.locator('details').filter({
      has: admin
        .locator('summary')
        .filter({ hasText: new RegExp('^' + name + ' ·') }),
    })
    await panel.locator('summary').click()
    await panel
      .locator('select[name=project]')
      .selectOption(project.split('/').pop()!)
    await panel.getByText('Assign project').click()
    await expect(panel.getByText('revoke')).toBeVisible()
  }
  await shot(admin, 'assignment')
  expect((await site.goto(project))?.status()).toBe(200)
  const manager = await other('management'),
    buyer = await other('buyer'),
    staff = await other('staff'),
    finance = await other('finance')
  const scope = { project: '#QA-Orchid' }
  const due = '2099-01-01'
  await create(buyer, 'suppliers', 'QA-Supply')
  const request = await create(site, 'purchase-requests', 'QA-Equipment', {
    ...scope,
    description: 'Cabling',
    unit: 'm',
    quantity: '120.000',
    price: '1000',
  })
  await act(site, 'submit')
  await manager.goto(request)
  await shot(manager, 'purchase-approval')
  await act(manager, 'approve')
  await create(buyer, 'purchase-orders', 'QA-Materials', {
    ...scope,
    party: '#QA-Supply',
    parent: '#QA-Equipment',
    quantity: '120',
    price: '1000',
  })
  await act(buyer, 'deliver')
  await create(admin, 'assignments', 'QA-Contract', {
    ...scope,
    party: '#QA-Installer',
    amount: '60000',
  })
  const assignment = { ...scope, parent: '#QA-Contract' }
  await create(admin, 'personnel-allocations', 'QA-Labour', {
    ...assignment,
    amount: '30000',
  })
  await create(finance, 'subcontractor-billing', 'QA-VendorBill', {
    ...assignment,
    amount: '60000',
  })
  await act(finance, 'issue')
  await create(finance, 'subcontractor-payments', 'QA-VendorPaid', {
    ...scope,
    parent: '#QA-VendorBill',
    amount: '30000',
  })
  const budget = await create(staff, 'budgets', 'QA-Travel', {
    ...scope,
    due,
    detail: 'Transport',
    amount: '25000',
  })
  const upload = async (content: string) => {
    await staff.locator('input[type=file]').setInputFiles({
      name: 'receipt.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from(content),
    })
    await click(staff, 'Upload')
  }
  await upload('invalid')
  await expect(staff.getByText(/Upload failed/)).toBeVisible()
  await shot(staff, 'attachment-error')
  await phone(staff, 'attachment-error')
  await upload('%PDF-fixture')
  const path = (await staff
    .getByText('Download document 1')
    .getAttribute('href', { timeout: 6000 }))!
  expect((await staff.request.get(path)).status()).toBe(200)
  expect((await buyer.request.get(path)).status()).toBe(404)
  await act(staff, 'submit')
  await manager.goto(budget)
  await manager.getByLabel('Approved PHP').fill('22000')
  await shot(manager, 'budget-approval')
  await phone(manager, 'budget-approval')
  await act(manager, 'approve')
  const funds = { ...scope, parent: '#QA-Travel' }
  await create(finance, 'releases', 'QA-Advance', { ...funds, amount: '22000' })
  await create(staff, 'expenses', 'QA-Expense', { ...funds, amount: '20000' })
  await staff.goto(budget)
  await act(staff, 'reconcile')
  await finance.goto(budget)
  await click(finance, 'close')
  await expect(finance.getByText(/Could not save/)).toBeVisible()
  await shot(finance, 'close-error')
  await create(finance, 'returns', 'QA-Refund', { ...funds, amount: '2000' })
  await finance.goto(budget)
  await act(finance, 'close')
  await expect(finance.getByText(/To reconcile ₱0.00/).first()).toBeVisible()
  await create(finance, 'customer-orders', 'QA-Order', {
    ...scope,
    amount: '350000',
  })
  await create(finance, 'billing', 'QA-Invoice', {
    ...scope,
    parent: '#QA-Order',
    due,
    amount: '350000',
  })
  await act(finance, 'issue')
  await create(finance, 'collections', 'QA-Receipt', {
    ...scope,
    parent: '#QA-Invoice',
    amount: '255000',
  })
  await finance.goto('/accounting')
  await expect(
    finance.getByText(/Outstanding ₱95,000.00/).first(),
  ).toBeVisible()
  await shot(finance, 'accounting')
  await finance.goto(project)
  for (const width of [390, 820, 1440]) {
    await finance.setViewportSize({ width, height: 900 })
    await expect(
      finance.getByText(/Direct costs ₱200,000.00.*₱150,000.00/).first(),
    ).toBeVisible()
    expect(
      await finance.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width)
    expect(
      await finance.evaluate(() =>
        Array.from(document.images).every((i) => i.naturalWidth > 0),
      ),
    ).toBeTruthy()
    await shot(finance, 'detail-' + width)
    if (process.env.QA_EVIDENCE === '1')
      await finance.screenshot({
        path: 'docs/qa/evidence/project-' + width + '.png',
        fullPage: true,
      })
  }
  if (process.env.UI_CAPTURE) {
    for (const width of [390, 820, 1280, 1440]) {
      await admin.setViewportSize({ width, height: 900 })
      await admin.goto('/')
      await shot(admin, 'dashboard-' + width)
      if (width === 390) {
        const menu = admin.getByRole('button', { name: 'Menu' })
        await menu.focus()
        await admin.keyboard.press('Enter')
        await expect(admin.getByRole('navigation')).toBeVisible()
        await shot(admin, 'mobile-menu')
        await menu.press('Enter')
        await expect(admin.getByRole('navigation')).toBeHidden()
      }
    }
    await admin.goto('/projects')
    await shot(admin, 'listing')
  }
  await finance.goto('/reports')
  await shot(finance, 'reports')
  await phone(finance, 'reports')
  await finance.emulateMedia({ media: 'print' })
  await expect(finance.locator('aside')).toBeHidden()
  await expect(finance.locator('tbody')).toContainText(
    'Direct costs ₱200,000.00',
  )
  await expect(finance.locator('tbody')).toContainText('₱150,000.00')
  await finance.emulateMedia({ media: 'screen' })
  await finance.getByRole('searchbox').fill('QA-Orchid')
  const download = finance.waitForEvent('download')
  await click(finance, 'Excel')
  const [headers, ...data] = await readSheet(await (await download).path())
  const rows = data.map((row) =>
    Object.fromEntries(headers.map((key, i) => [String(key), row[i]])),
  )
  expect(rows.find((r) => r.Reference === 'QA-Orchid')).toMatchObject({
    PHP: 350000,
    'Direct costs (PHP)': 200000,
    'Gross profit (PHP)': 150000,
  })
  expect(rows.find((r) => r.Reference === 'QA-Invoice')).toMatchObject({
    'Outstanding (PHP)': 95000,
  })
  const csvDownload = finance.waitForEvent('download')
  await click(finance, 'CSV')
  const csv = await readFile(await (await csvDownload).path(), 'utf8')
  expect(
    csv
      .split('\n')
      .find(
        (r) =>
          r.includes('QA-Orchid ·') || r.includes('"QA-Orchid","QA-Orchid"'),
      ),
  ).toContain('"200000","150000"')
  await staff.goto('/notifications')
  await expect(
    staff.getByText('Mark read', { exact: true }).first(),
  ).toBeVisible()
  await shot(staff, 'notifications')
  await phone(staff, 'notifications')
  await click(staff, 'Mark all as read')
  await expect(staff.getByText('Mark read', { exact: true })).toHaveCount(0)
  await admin.goto('/users')
  await admin
    .locator('summary')
    .filter({ hasText: /^site ·/ })
    .click()
  const revoke = admin
    .locator('details')
    .filter({ has: admin.locator('summary').filter({ hasText: /^site ·/ }) })
    .getByRole('button', { name: 'revoke' })
  admin.once('dialog', (dialog) => dialog.dismiss())
  await revoke.click()
  await expect(revoke).toBeVisible()
  admin.once('dialog', (dialog) => dialog.accept())
  await revoke.click()
  await expect(revoke).toHaveCount(0)
  expect((await site.goto(project))?.status()).toBe(404)
  for (const p of [staff, site, buyer, manager, finance]) await p.close()
  for (const [key, scan] of Object.entries(scans)) {
    expect(scan, key).toMatchObject({ overflow: 0, violations: [] })
  }
})

test('invalid confirmation and missing profile both fail closed', async ({
  page,
}) => {
  test.skip(process.env.LOCAL_PROTOCOL_FIXTURE !== '1')
  await page.goto('/confirm')
  await page.getByLabel('Email', { exact: true }).fill('admin@example.invalid')
  await page.getByLabel('Confirmation code').fill('000000')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByText(/Unable to authenticate/)).toBeVisible()
  await page.getByLabel('Email', { exact: true }).fill('orphan@example.invalid')
  await page.getByLabel('Password', { exact: true }).fill('fixture')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByText('No active workspace access.')).toBeVisible()
})

test('mobile form, duplicate feedback, empty search and cancelled workbook preview', async ({
  page,
}) => {
  test.skip(process.env.LOCAL_PROTOCOL_FIXTURE !== '1')
  await page.setViewportSize({ width: 390, height: 844 })
  await signIn(page, 'admin')
  await page.goto('/clients')
  await page.getByRole('searchbox').fill('NO_MATCH_SYNTHETIC')
  await expect(page.getByText('No matching records.')).toBeVisible()
  await page.getByRole('searchbox').clear()
  const add = async () => {
    await page.getByText('New record').click()
    const field = page.getByLabel('Reference', { exact: true })
    await field.focus()
    await field.press('Tab')
    await expect(page.getByLabel('Company name')).toBeFocused()
    await field.fill('QA-MAPPING')
    await page.getByLabel('Company name').fill('Mapping customer')
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(390)
    await page.getByText('Save record').click()
  }
  await add()
  await expect(
    page.getByRole('link', { name: /Mapping customer/ }),
  ).toBeVisible()
  await add()
  await expect(page.getByText(/duplicate references/)).toBeVisible()
  await page.goto('/projects')
  await page.getByText('Import projects from Excel').click()
  const upload = async (duplicate: boolean) => {
    const row = [
      'QA-CANCEL',
      'Preview',
      'Mapping customer',
      10,
      '2026-01-01',
      '2026-02-01',
      'CCTV Systems',
      'Supply',
    ]
    const sheet = write([
      [
        'Project reference',
        'Scope of works',
        'Company name',
        'Contract price',
        'Start date',
        'Target completion',
        'Category',
        'Service type',
      ],
      row,
      ...(duplicate ? [row] : []),
    ])

    await page.locator('input[type=file]').setInputFiles({
      name: 'preview.xlsx',
      mimeType:
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer: await sheet.toBuffer(),
    })
  }
  await upload(true)
  await expect(page.getByText(/missing or duplicate reference/)).toBeVisible()
  const confirm = page.getByText('Confirm import')
  await expect(confirm).toBeDisabled()
  await upload(false)
  await expect(confirm).toBeEnabled()
  page.once('dialog', (d) => d.dismiss())
  await confirm.click()
  await page.reload()
  await expect(page.getByRole('link', { name: /QA-CANCEL/ })).toHaveCount(0)
})
