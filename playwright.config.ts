import { defineConfig, devices } from '@playwright/test'

const externalBaseURL = process.env.PLAYWRIGHT_BASE_URL
const baseURL = externalBaseURL || 'http://127.0.0.1:3000'

export default defineConfig({
  testDir: './tests',
  testIgnore:
    process.env.CRYMTON_LOCAL_DEMO === '1'
      ? [
          '**/live.spec.ts',
          process.env.NEXT_PUBLIC_APP_EDITION === 'full'
            ? '**/phase1*.spec.ts'
            : '**/operations.spec.ts',
        ]
      : ['**/phase1*.spec.ts', '**/operations.spec.ts'],
  fullyParallel: true,
  workers: 2,
  use: {
    baseURL,
    trace: 'retain-on-failure',
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE }
      : {},
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 960 },
      },
    },
  ],
  webServer: externalBaseURL
    ? undefined
    : {
        command: 'npm run start -- --hostname 127.0.0.1 --port 3000',
        url: 'http://127.0.0.1:3000',
        reuseExistingServer: false,
        timeout: 60000,
      },
})
