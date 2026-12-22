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
