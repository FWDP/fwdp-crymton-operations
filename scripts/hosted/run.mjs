import { chromium } from '@playwright/test'
import { createInterface } from 'node:readline/promises'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { release } from 'node:os'
import { channel, launch } from '../../playwright.hosted.config.mjs'
import { openRun } from './report.mjs'
import { security } from './security.mjs'
import { exercise } from './workflow.mjs'

process.umask(0o077)
const cli = createInterface({ input: process.stdin, output: process.stdout })
let browser
const ask = async (message) => (await cli.question(message + '\n> ')).trim()
const git = (...args) =>
  execFileSync('git', args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim()
async function main() {
  const flags = process.argv.slice(2)
  if (
    flags.length > 1 ||
    flags.some(
      (f) =>
        !['--new', '--preflight', '--regression', '--security'].includes(f),
    )
  )
    throw Error()
  const privateCheck = flags.includes('--security')
  const regression = flags.includes('--regression')
  if (!['chrome', 'chromium'].includes(channel)) throw Error()
  if (
    channel === 'chromium' &&
    process.platform === 'darwin' &&
    Number(release().split('.')[0]) < 23
  ) {
    console.error(
      'For macOS 13 use QA_BROWSER=chrome npm run qa:hosted -- --preflight with installed Google Chrome.',
    )
    throw Error()
  }
  if (
    (!process.stdin.isTTY && !flags.includes('--preflight')) ||
    process.env.DEBUG ||
    process.env.PWDEBUG ||
    process.env.PLAYWRIGHT_TRACE ||
    process.env.NODE_DEBUG ||
    process.env.LOCAL_PROTOCOL_FIXTURE ||
    process.env.CRYMTON_LOCAL_DEMO
  )
    throw Error()
  browser = await chromium.launch(launch)
  console.log(channel, browser.version())
  if (flags.includes('--preflight')) {
    const page = await browser.newPage()
    await page.goto('about:blank')
    console.log('Browser launch OK. No hosted connection attempted.')
    return
  }
  const branch = 'feature/crymton-production-v1'
  const revision = git('rev-parse', 'HEAD')
  if (
    git('branch', '--show-current') !== branch ||
    git('rev-parse', 'origin/' + branch) !== revision ||
    git('status', '--porcelain')
  )
    throw Error()
  console.log(
    'Check the branch alias in Vercel Deployments. Expected source SHA',
    revision,
  )
  console.log(
    'Confirm Preview scope, development project gfxnotuborjctcgrbiua, EMAIL_MODE disabled and synthetic accounts only. Never enter credentials here.',
  )
  if (
    (await ask(
      privateCheck
        ? 'Disposable Auth checks only. Enter the first 12 characters of the verified Preview SHA.'
        : regression
          ? 'Read-only regression of QA50ae9ac5da98. Enter the first 12 characters of the verified Preview SHA.'
          : 'Enter the first 12 characters of the deployed SHA to authorize synthetic writes, or Ctrl-C to stop.',
    )) !== revision.slice(0, 12)
  )
    throw Error()
  if (privateCheck) {
    if (!(await security(browser, ask, revision))) process.exitCode = 1
    return
  }
  const run = openRun(
    resolve('.crymton-qa', regression ? 'regression/' + revision : '.'),
    revision,
    flags.includes('--new'),
    regression,
  )
  console.log('Run', run.state.id, '•', run.dir)
  run.snapshot()
  await exercise(browser, run, ask)
  if (run.state.results.some((x) => x !== 'PASS')) process.exitCode = 1
  console.log(
    'Review evidence/index.html and manual.txt. Only share the inspected evidence.zip.',
  )
}
try {
  await main()
} catch {
  console.error(
    'Stopped safely. Check Git revision, interactive Terminal, debug flags, browser installation and the current run report. Use QA_BROWSER=chrome for installed Chrome or install bundled Chromium on supported systems. Rerun the same mode to resume. No raw errors exported.',
  )
  process.exitCode = 1
} finally {
  cli.close()
  await browser?.close().catch(() => {})
}
