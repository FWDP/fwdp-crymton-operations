import { test, expect } from '@playwright/test'
import { applicationOrigin } from '../lib/live/origin'
test('links accept only exact configured origins', () => {
  expect(applicationOrigin('https://example.invalid/')).toBe(
    'https://example.invalid',
  )
  expect(applicationOrigin('http://localhost:3000')).toBe(
    'http://localhost:3000',
  )
  for (const bad of [
    'http://example.invalid',
    'https://user@example.invalid',
    'https://example.invalid/path',
    'https://example.invalid?return=x',
    'https://example.invalid#x',
    'javascript:alert(1)',
    '',
  ])
    expect(applicationOrigin(bad)).toBeUndefined()
})
