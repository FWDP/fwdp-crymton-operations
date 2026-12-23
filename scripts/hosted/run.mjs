import { chromium } from '@playwright/test'
import { createInterface } from 'node:readline/promises'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { launch } from '../../playwright.hosted.config.mjs'
import { openRun } from './report.mjs'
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
try {
  if (
    !process.stdin.isTTY ||
    process.env.DEBUG ||
    process.env.PWDEBUG ||
    process.env.PLAYWRIGHT_TRACE ||
    process.env.NODE_DEBUG ||
    process.env.LOCAL_PROTOCOL_FIXTURE ||
    process.env.CRYMTON_LOCAL_DEMO
  )
    throw Error()
  const branch = 'feature/crymton-production-v1'
  if (git('branch', '--show-current') !== branch) throw Error()
  const revision = git('rev-parse', 'HEAD')
  if (
    git(
      'diff',
      '--name-only',
      'eda115dea894790d0559ebb28ee6443806c99d0b',
      'HEAD',
      '--',
      'app',
      'components',
      'lib/live',
      'supabase',
      'proxy.ts',
      'next.config.ts',
    )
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
      'Enter the first 12 characters of the deployed SHA to authorize synthetic writes, or Ctrl-C to stop.',
    )) !== revision.slice(0, 12)
  )
    throw Error()
  const run = openRun(
    resolve('.crymton-qa'),
    revision,
    process.argv.includes('--new'),
  )
  console.log('Run', run.state.id, '•', run.dir)
  run.snapshot()
  browser = await chromium.launch(launch)
  await exercise(browser, run, ask)
  if (run.state.results.some((x) => x !== 'PASS')) process.exitCode = 1
  console.log(
    'Review evidence/index.html and manual.txt. Only share the inspected evidence.zip.',
  )
} catch {
  console.error(
    'Stopped safely. Check Git revision, interactive Terminal, debug flags, browser installation and the current run report. No raw errors exported.',
  )
  process.exitCode = 1
} finally {
  cli.close()
  await browser?.close().catch(() => {})
}
