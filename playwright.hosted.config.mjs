// Playwright Library configuration. Deliberately independent of the local
// test runner, its webServer, automatic attachments and raw error reporters.
export const origin =
  'https://fwdp-crymton-operations-git-featu-b5164b-gengineerings-projects.vercel.app'
export const channel = process.env.QA_BROWSER || 'chromium'
export const launch = {
  headless: false,
  ...(channel === 'chrome' ? { channel } : {}),
}
export const context = {
  baseURL: origin,
  acceptDownloads: true,
  viewport: { width: 1400, height: 940 },
}
export const roles = {
  admin: 'Administrator',
  manager: 'Management',
  site: 'Project Staff',
  buyer: 'Purchasing Staff',
  finance: 'Accounting Staff',
  staff: 'Requesting Personnel',
}
