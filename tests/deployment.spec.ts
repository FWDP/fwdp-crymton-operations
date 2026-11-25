import { expect, test } from '@playwright/test'

test('production health and repository asset isolation', async ({ request }) => {
  const health = await request.get('/api/health')
  expect(health.status()).toBe(200)
  expect(health.headers()['cache-control']).toBe('no-store')
  expect(await health.json()).toEqual({ status: 'ok' })

  for (const path of [
    '/docs/reference/Sample%20format%20of%20projects.xlsx',
    '/reference/Sample%20format%20of%20projects.xlsx',
    '/Sample%20format%20of%20projects.xlsx',
  ]) {
    expect((await request.get(path)).status()).toBe(404)
  }
})
