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
