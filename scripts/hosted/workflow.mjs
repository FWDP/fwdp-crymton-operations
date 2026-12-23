import { expect } from '@playwright/test'
import { readSheet } from 'read-excel-file/node'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { origin, context, roles } from '../../playwright.hosted.config.mjs'
import { cases, regressionCases } from './report.mjs'

const verify = (condition) => {
  if (!condition) throw Error('assertion')
}
const btn = (p, name) => p.getByRole('button', { name, exact: true })
const click = (p, name) => btn(p, name).click()
const field = (p, name) => p.locator('[name="' + name + '"]')
const detail = (p, key) =>
  p
    .locator('dl > div')
    .filter({
      has: p.locator('dt').filter({ hasText: new RegExp('^' + key + '$') }),
    })
    .locator('dd')
const status = (p) => detail(p, 'Status').innerText()
const receipt = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
)
class Blocked extends Error {}
const checkOrigin = (p) => {
  if (new URL(p.url()).origin !== origin) throw new Blocked()
}
async function visit(p, path, expected = 200) {
  const response = await p.goto(path, { waitUntil: 'domcontentloaded' })
  checkOrigin(p)
  if (await p.locator('input[name=password]').count()) throw new Blocked()
  verify(response?.status() === expected)
  if (expected === 200) await p.locator('main header').waitFor()
}
async function api(p, path, code) {
  verify(path.startsWith('/') && !path.startsWith('//'))
  const r = await p.request.get(origin + path, { maxRedirects: 0 })
  if ([301, 302, 307, 308].includes(r.status())) throw new Blocked()
  verify(r.status() === code)
  return r
}
export async function exercise(browser, { state: s, snapshot, out }, ask) {
  const plan = s.regression ? regressionCases : cases
  const ref = (key) => (s.regression ? 'QA50ae9ac5da98' : s.id) + '-' + key
  const paths = s.records
  const pages = {}
  let operation = 'Initialize'
  function note(label) {
    operation = label
    console.log('  ' + label)
  }
  async function stage(i, action, requires = [], repeat = false) {
    if (!repeat && s.results[i] === 'PASS') return true
    if (requires.some((j) => s.results[j] !== 'PASS')) {
      s.reason[i] = 4
      s.results[i] = 'BLOCKED'
      snapshot()
      return false
    }
    note('[' + (i + 1) + '/' + plan.length + '] ' + plan[i])
    s.results[i] = 'RUNNING'
    snapshot()
    try {
      await action()
      s.results[i] = 'PASS'
    } catch (e) {
      s.reason[i] = e instanceof Blocked ? 0 : e.name === 'TimeoutError' ? 1 : 2
      s.results[i] = e instanceof Blocked ? 'BLOCKED' : 'FAIL'
      console.log(
        s.results[i] +
          ' during ' +
          operation +
          '. Inspect the browser privately. No exception text is saved.',
      )
    }
    snapshot()
    return s.results[i] === 'PASS'
  }
  async function permit(p, message) {
    await p.bringToFront()
    if (
      (await ask(
        'Use the browser window just brought forward. ' +
          message +
          ' Return to Terminal. Type yes to continue or skip to leave blocked.',
      )) !== 'yes'
    )
      throw new Blocked()
    checkOrigin(p)
  }
  async function blank() {
    const c = await browser.newContext(context)
    c.setDefaultTimeout(20000)
    const p = await c.newPage()
    await p.goto('/', { waitUntil: 'domcontentloaded', timeout: 60000 })
    return p
  }
  async function identity(p, role) {
    checkOrigin(p)
    const line = (await p.locator('main header div').innerText())
      .split('\n')
      .at(-1)
      .trim()
    const suffix = ' · ' + role
    verify(line.endsWith(suffix))
    return line.slice(0, -suffix.length)
  }
  async function login(key) {
    const p = await blank()
    await permit(
      p,
      'First complete Vercel team SSO. Then click CRYMTON Sign in privately for ' +
        roles[key] +
        '. Leave the dashboard open.',
    )
    while (
      !(await p.locator('main header').count()) ||
      !(await p.locator('main h1').innerText()).includes('Dashboard')
    ) {
      await permit(
        p,
        'Finish CRYMTON sign in as ' +
          roles[key] +
          '. Open Dashboard before confirming.',
      )
    }
    const name = await identity(p, roles[key])
    if (key !== 'admin' && !/^QA-[A-Za-z0-9_-]{1,50}$/.test(name))
      throw new Blocked()
    if (s.names[key] && s.names[key] !== name) throw new Blocked()
    s.names[key] = name
    pages[key] = p
    return p
  }
  const panel = (p, name) =>
    p
      .locator('details')
      .filter({ has: p.locator('summary').filter({ hasText: name + ' · ' }) })
  async function userPanel(p, name) {
    const d = panel(p, name)
    await expect(d).toHaveCount(1)
    if (!(await d.evaluate((e) => e.open))) await d.locator('summary').click()
    verify((await d.locator('input[name=name]').inputValue()) === name)
    return d
  }
  async function locate(p, kind, key) {
    await visit(p, '/' + kind)
    const link = p.getByRole('link', {
      name: ref(key) + ' · ' + ref(key),
      exact: true,
    })
    if (!(await link.count())) return null
    const path = await link.getAttribute('href')
    verify(new RegExp('^/' + kind + '/[0-9a-f-]{36}$').test(path))
    return path
  }
  async function prepare(p, kind, key, values) {
    await visit(p, '/' + kind)
    await click(p, 'New record')
    const form = p.locator('form').filter({ hasText: 'Save record' })
    for (const [k, v] of Object.entries({
      reference: ref(key),
      name: ref(key),
      ...values,
    })) {
      const input = field(form, k)
      if (v.startsWith('#'))
        await input.selectOption(paths[v.slice(1)].split('/').pop())
      else await input.fill(v)
    }
    checkOrigin(p)
  }
  async function create(p, kind, key, values = {}) {
    note('Verify or create ' + key)
    const existing = await locate(p, kind, key)
    if (existing) {
      verify(!paths[key] || paths[key] === existing)
      paths[key] = existing
    } else {
      if (paths[key]) throw new Blocked()
      await prepare(p, kind, key, values)
      await click(p, 'Save record')
      const link = p.getByRole('link', {
        name: ref(key) + ' · ' + ref(key),
        exact: true,
      })
      await link.waitFor()
      paths[key] = await link.getAttribute('href')
    }
    verify(new RegExp('^/' + kind + '/[0-9a-f-]{36}$').test(paths[key]))
    snapshot()
    await visit(p, paths[key])
    await expect(detail(p, 'Reference')).toHaveText(ref(key))
    if (values.amount)
      await expect(detail(p, 'PHP')).toHaveText(money(+values.amount))
  }
  function money(n) {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP',
    }).format(n)
  }
  async function transition(p, key, from, op, to, approval) {
    note(key + ' ' + op)
    await visit(p, paths[key])
    if ((await status(p)) === from) {
      if (op === 'approve') {
        if (approval) await field(p, 'approved').fill(approval)
        await permit(
          p,
          'Review ' +
            ref(key) +
            ' and authorize approval of PHP ' +
            (approval || '120000') +
            '. Leave the form open.',
        )
      }
      await click(p, op)
      await expect(detail(p, 'Status')).toHaveText(to, { timeout: 20000 })
    } else verify((await status(p)) === to)
  }
  async function once(key, action) {
    if (s.done[key]) return
    await action()
    s.done[key] = true
    snapshot()
  }
  async function photo(p, key) {
    checkOrigin(p)
    const box = detail(p, 'Details')
    const text = await box.innerText()
    verify(/^[A-Za-z0-9 ,.·₱%\n]+$/.test(text) && text.includes('₱'))
    verify((await box.locator('*').count()) === 0)
    const title = await detail(p, 'Reference').innerText()
    verify(
      title ===
        ref({ budget: 'Travel', invoice: 'Invoice', project: 'Orchid' }[key]),
    )
    verify(/^(Requested |Paid |[0-9]+% physical )/.test(text))
    await box.screenshot({
      path: join(out, key + '.png'),
      animations: 'disabled',
    })
    if (!s.photos.includes(key)) s.photos.push(key)
  }
  if (
    !(await stage(
      0,
      async () => {
        const p = await login('admin')
        verify(
          (await (await api(p, '/api/health', 200)).json()).status === 'ok',
        )
        await visit(p, '/users')
        await expect(
          p.getByText('Invite employee', { exact: true }),
        ).toBeVisible()
      },
      [],
      true,
    ))
  )
    return
  const admin = pages.admin
  const disposable = ref('Disposable')
  let temp
  if (!s.regression) {
    await stage(1, async () => {
      await visit(admin, '/users')
      if (!(await panel(admin, disposable).count())) {
        await admin.getByPlaceholder('Full name').fill(disposable)
        if (s.pending.invite) {
          console.log(
            'Invitation pending. Inspect Auth and User Management privately. Do not resend. Resume once the matching profile exists.',
          )
          throw new Blocked()
        }
        do {
          await permit(
            admin,
            'Enter the approved disposable mailbox in the prefilled invitation. Leave Requesting Personnel selected. Authorize one invitation without clicking invite.',
          )
          if (await panel(admin, disposable).count()) break
        } while (
          !(await admin
            .getByPlaceholder('Email')
            .evaluate((e) => e.reportValidity()))
        )
        if (!(await panel(admin, disposable).count())) {
          verify(
            (await admin.getByPlaceholder('Full name').inputValue()) ===
              disposable,
          )
          verify(
            (await admin
              .locator('form')
              .filter({ has: admin.getByPlaceholder('Email') })
              .locator('select')
              .inputValue()) === roles.staff,
          )
          s.pending.invite = true
          snapshot()
          await click(admin, 'invite')
          await panel(admin, disposable).waitFor()
        }
      }
      temp = await blank()
      await permit(
        temp,
        'Disposable Requesting Personnel. Complete Vercel login. Already activated? Sign in normally. Otherwise use the link. Use Enter invitation or reset code, choose invite, set a password privately and leave the disposable dashboard open.',
      )
      verify((await identity(temp, roles.staff)) === disposable)
    })
    await stage(
      2,
      async () => {
        if (!temp) temp = await blank()
        if (await temp.locator('main header').count()) {
          await click(temp, 'Sign out')
          await btn(temp, 'Sign in').waitFor()
        }
        await permit(
          temp,
          'Complete Vercel login if needed. Enter the disposable email only. Authorize Send reset code. Do not click it.',
        )
        while (
          !(await field(temp, 'email').evaluate((e) => e.reportValidity()))
        )
          await permit(
            temp,
            'Enter the disposable Requesting Personnel email in the browser. Do not click Send reset code.',
          )
        await click(temp, 'Send reset code')
        await expect(
          temp.getByText(/check your email for a recovery code/i),
        ).toBeVisible({ timeout: 15000 })
        await permit(
          temp,
          'Use recovery code entry and set a new password privately. Leave the disposable dashboard open.',
        )
        verify((await identity(temp, roles.staff)) === disposable)
        await click(temp, 'Sign out')
        await btn(temp, 'Sign in').waitFor()
        await permit(temp, 'Sign in with the new password in this window.')
        verify((await identity(temp, roles.staff)) === disposable)
      },
      [1],
    )
    await stage(
      3,
      async () => {
        async function update(active, role) {
          await visit(admin, '/users')
          const d = await userPanel(admin, disposable)
          await d.locator('select[name=role]').selectOption(role)
          await d.locator('[name=active]').setChecked(active)
          if (!active)
            admin.once('dialog', (dialog) =>
              dialog.message().startsWith('Confirm Update profile?')
                ? dialog.accept()
                : dialog.dismiss(),
            )
          await click(d, 'Update profile')
          await expect(d.locator('summary')).toHaveText(
            disposable +
              ' · ' +
              role +
              ' · ' +
              (active ? 'Active' : 'Inactive'),
            { timeout: 15000 },
          )
        }
        await permit(
          admin,
          'Allow temporary role change and deactivation only for ' +
            disposable +
            '?',
        )
        try {
          await update(true, roles.site)
          if (!temp) {
            temp = await blank()
            await permit(
              temp,
              'Sign in as ' + disposable + ' (now Project Staff).',
            )
          }
          await visit(temp, '/')
          verify((await identity(temp, roles.site)) === disposable)
          await update(false, roles.site)
          await temp.goto('/')
          await expect(
            temp.getByText('No active workspace access.'),
          ).toBeVisible()
        } finally {
          await update(true, roles.staff)
        }
        await visit(temp, '/')
        verify((await identity(temp, roles.staff)) === disposable)
      },
      [2],
    )
  }
  const rules = {
    manager: ['accounting', 'users', 'settings'],
    site: ['purchase-requests', 'accounting', 'users'],
    buyer: ['purchase-orders', 'billing', 'users'],
    finance: ['billing', 'purchase-requests', 'users'],
    staff: ['budgets', 'purchase-orders', 'accounting', 'users'],
  }
  if (
    !(await stage(
      s.regression ? 1 : 4,
      async () => {
        await visit(admin, '/users')
        if (!s.regression)
          await permit(
            admin,
            'Verify that the five controlled QA- profiles are active. If needed invite them here, one for each non-admin role. Complete activation privately before each sign-in. Confirm to begin isolated role sessions.',
          )
        for (const [k, [allowed, ...denied]] of Object.entries(rules)) {
          const p = await login(k)
          await visit(p, '/' + allowed)
          for (const route of denied) await visit(p, '/' + route, 404)
        }
        verify(new Set(Object.values(s.names)).size === 6)
      },
      [],
      true,
    ))
  )
    return
  const { manager, site, buyer, finance, staff } = pages
  async function checkReports() {
    await visit(finance, '/accounting')
    await finance.getByRole('searchbox').fill(ref('Orchid'))
    await finance
      .getByText(/Outstanding ₱95,000.00/)
      .first()
      .waitFor()
    await visit(finance, paths.Orchid)
    const text = await detail(finance, 'Details').innerText()
    verify(
      text.includes('Direct costs ' + money(200000)) &&
        text.includes(
          'Gross profit before overhead and taxes ' + money(150000),
        ),
    )
    await photo(finance, 'project')
    await visit(finance, '/reports')
    await finance.getByRole('searchbox').fill(ref('Orchid'))
    await finance.emulateMedia({ media: 'print' })
    try {
      await expect(finance.locator('aside')).toBeHidden()
      await expect(finance.locator('tbody')).toContainText(
        'Direct costs ' + money(200000),
      )
      await expect(finance.locator('tbody')).toContainText(money(150000))
    } finally {
      await finance.emulateMedia({ media: 'screen' })
    }
    const download = async (label) => {
      const event = finance.waitForEvent('download')
      await click(finance, label)
      return await event
    }
    const excel = await download('Excel')
    const [headers, ...data] = await readSheet(await excel.path())
    await excel.delete()
    const rows = data.map((row) =>
      Object.fromEntries(headers.map((h, i) => [String(h), row[i]])),
    )
    verify(rows.every((r) => String(r.Reference).startsWith(ref(''))))
    const read = (key, column = 'PHP') => {
      const found = rows.filter((r) => r.Reference === ref(key))
      verify(found.length === 1 && Number.isFinite(found[0][column]))
      return found[0][column]
    }
    const amounts = {
      contract: read('Orchid'),
      materials: read('Materials'),
      subcontract: read('Contract'),
      requested: read('Travel'),
      approved: Number(
        (
          String(rows.find((r) => r.Reference === ref('Travel')).Details).match(
            /Approved ₱([0-9,.]+)/,
          )?.[1] || ''
        ).replaceAll(',', ''),
      ),
      released: read('Advance'),
      spent: read('Expense'),
      returned: read('Refund'),
      billing: read('Invoice'),
      collected: read(s.winner),
      outstanding: read('Invoice', 'Outstanding (PHP)'),
      cost: read('Orchid', 'Direct costs (PHP)'),
      profit: read('Orchid', 'Gross profit (PHP)'),
    }
    s.totals = amounts
    snapshot()
    expect(amounts).toEqual({
      contract: 350000,
      materials: 120000,
      subcontract: 60000,
      requested: 25000,
      approved: 22000,
      released: 22000,
      spent: 20000,
      returned: 2000,
      billing: 350000,
      collected: 255000,
      outstanding: 95000,
      cost: 200000,
      profit: 150000,
    })
    verify(
      amounts.cost ===
        amounts.materials + amounts.subcontract + amounts.spent &&
        amounts.profit === amounts.contract - amounts.cost &&
        amounts.released === amounts.spent + amounts.returned &&
        amounts.outstanding === amounts.billing - amounts.collected,
    )
    const csv = await download('CSV')
    const lines = readFileSync(await csv.path(), 'utf8').split('\n')
    await csv.delete()
    verify(
      lines.some(
        (l) => l.includes(ref('Orchid')) && l.includes('"200000","150000"'),
      ),
    )
  }
  if (s.regression) {
    const open = async (p, kind, key) => {
      const path = await locate(p, kind, key)
      verify(path)
      paths[key] = path
      snapshot()
      await visit(p, path)
      await expect(detail(p, 'Reference')).toHaveText(ref(key))
    }
    await stage(2, async () => {
      for (const key of ['Orchid', 'Restricted']) {
        await open(admin, 'projects', key)
        await visit(site, paths[key], 404)
      }
      await visit(finance, paths.Orchid)
    })
    await stage(3, async () => {
      await open(buyer, 'purchase-requests', 'Equipment')
      verify((await status(buyer)) === 'Converted')
      await open(buyer, 'purchase-orders', 'Materials')
      verify((await status(buyer)) === 'Delivered')
      await expect(detail(buyer, 'PHP')).toHaveText(money(120000))
    })
    await stage(4, async () => {
      await open(finance, 'subcontractor-billing', 'VendorBill')
      await expect(detail(finance, 'Details')).toContainText(
        'Outstanding ' + money(30000),
      )
    })
    await stage(5, async () => {
      await open(staff, 'budgets', 'Travel')
      const path = await staff
        .getByText('Download document 1', { exact: true })
        .getAttribute('href')
      verify(
        path.startsWith(
          '/api/evidence?path=' + paths.Travel.split('/').pop() + '/',
        ),
      )
      verify((await (await api(staff, path, 200)).body()).equals(receipt))
      await api(buyer, path, 404)
      await visit(buyer, paths.Travel, 404)
    })
    await stage(6, async () => {
      await open(manager, 'budgets', 'Travel')
      verify((await status(manager)) === 'Closed')
      await expect(detail(manager, 'Details')).toContainText(
        'To reconcile ' + money(0),
      )
      await photo(manager, 'budget')
      const history = manager
        .locator('details')
        .filter({ hasText: 'Activity history' })
      await history.locator('summary').click()
      for (const state of ['Submitted', 'Approved', 'Closed'])
        await expect(history).toContainText(state)
    })
    await stage(7, async () => {
      await open(finance, 'billing', 'Invoice')
      await expect(detail(finance, 'Details')).toContainText(
        'Paid ' + money(255000) + ' · Outstanding ' + money(95000),
      )
      await photo(finance, 'invoice')
      const wins = []
      for (const k of ['ReceiptA', 'ReceiptB'])
        if (await locate(finance, 'collections', k)) wins.push(k)
      verify(wins.length === 1)
      s.winner = wins[0]
      await open(finance, 'collections', s.winner)
      verify((await status(finance)) === 'Posted')
    })
    await stage(8, checkReports, [2, 7])
    await stage(9, async () => {
      await visit(staff, '/notifications')
      await staff
        .locator('section')
        .filter({ hasText: ref('Travel') })
        .first()
        .waitFor()
    })
    return
  }
  const scope = { project: '#Orchid' },
    due = '2099-01-01'
  const scoped = { site, buyer, finance, staff }
  const grantPanel = async (k) => {
    await visit(admin, '/users')
    const d = await userPanel(admin, s.names[k])
    await expect(d.locator('summary')).toHaveText(
      s.names[k] + ' · ' + roles[k] + ' · Active',
    )
    return d
  }
  const revokeForm = (d) =>
    d
      .locator('form')
      .filter({ hasText: ref('Orchid') })
      .filter({
        has: admin.getByRole('button', { name: 'revoke', exact: true }),
      })
  await stage(5, async () => {
    await create(admin, 'clients', 'Customer')
    await create(admin, 'subcontractors', 'Installer')
    await create(admin, 'projects', 'Orchid', {
      party: '#Customer',
      due,
      progress: '15',
      amount: '350000',
    })
    await create(admin, 'projects', 'Restricted', {
      party: '#Customer',
      due,
      progress: '0',
      amount: '100',
    })
    for (const [k, p] of Object.entries(scoped)) {
      await visit(p, paths.Restricted, 404)
      const d = await grantPanel(k)
      if (!(await revokeForm(d).count())) {
        await visit(p, paths.Orchid, 404)
        await d
          .locator('select[name=project]')
          .selectOption(paths.Orchid.split('/').pop())
        await click(d, 'Assign project')
        await revokeForm(d).waitFor()
      }
      await visit(p, paths.Orchid)
    }
    await visit(manager, paths.Orchid)
  })
  await stage(
    6,
    async () => {
      await create(buyer, 'suppliers', 'Supply')
      await create(site, 'purchase-requests', 'Equipment', {
        ...scope,
        description: 'Cable',
        unit: 'm',
        quantity: '120',
        price: '1000',
      })
      await once('request', () =>
        transition(site, 'Equipment', 'Draft', 'submit', 'Submitted'),
      )
      await once('requestApproval', () =>
        transition(manager, 'Equipment', 'Submitted', 'approve', 'Approved'),
      )
      await create(buyer, 'purchase-orders', 'Materials', {
        ...scope,
        party: '#Supply',
        parent: '#Equipment',
      })
      await expect(detail(buyer, 'PHP')).toHaveText(money(120000))
      await transition(buyer, 'Materials', 'Ordered', 'deliver', 'Delivered')
      await visit(buyer, paths.Equipment)
      verify((await status(buyer)) === 'Converted')
      await expect(buyer.getByText('Convert to supplier PO')).toHaveCount(0)
      await visit(buyer, '/purchase-orders')
      await click(buyer, 'New record')
      await buyer
        .locator('select[name=project]')
        .selectOption(paths.Orchid.split('/').pop())
      await expect(
        buyer
          .locator('select[name=parent] option')
          .filter({ hasText: ref('Equipment') }),
      ).toHaveCount(0)
    },
    [5],
  )
  await stage(
    7,
    async () => {
      await create(admin, 'assignments', 'Contract', {
        ...scope,
        party: '#Installer',
        amount: '60000',
      })
      const contract = { ...scope, parent: '#Contract' }
      await create(admin, 'personnel-allocations', 'Labour', {
        ...contract,
        amount: '30000',
      })
      await create(finance, 'subcontractor-billing', 'VendorBill', {
        ...contract,
        amount: '60000',
      })
      await once('vendorIssue', () =>
        transition(finance, 'VendorBill', 'Draft', 'issue', 'Issued'),
      )
      await create(finance, 'subcontractor-payments', 'VendorPaid', {
        ...scope,
        parent: '#VendorBill',
        amount: '30000',
      })
      await visit(finance, paths.VendorBill)
      await expect(detail(finance, 'Details')).toContainText(
        'Outstanding ' + money(30000),
      )
    },
    [5],
  )
  await stage(
    8,
    async () => {
      await create(staff, 'budgets', 'Travel', {
        ...scope,
        due,
        detail: 'Transport',
        amount: '25000',
      })
      const doc = staff.getByText('Download document 1', { exact: true })
      if (!(await doc.count())) {
        const upload = async (buffer) => {
          await staff.locator('input[type=file]').setInputFiles({
            name: 'synthetic.png',
            mimeType: 'image/png',
            buffer,
          })
          await click(staff, 'Upload')
        }
        await upload(Buffer.from('invalid'))
        await staff.getByText(/Upload failed/).waitFor()
        await upload(receipt)
        await doc.waitFor()
      }
      const path = await doc.getAttribute('href')
      verify(
        path.startsWith(
          '/api/evidence?path=' + paths.Travel.split('/').pop() + '/',
        ),
      )
      verify((await (await api(staff, path, 200)).body()).equals(receipt))
      await api(buyer, path, 404)
      await visit(buyer, paths.Travel, 404)
    },
    [5],
  )
  await stage(
    9,
    async () => {
      await once('submit', () =>
        transition(staff, 'Travel', 'Draft', 'submit', 'Submitted'),
      )
      await visit(staff, paths.Travel)
      await expect(btn(staff, 'approve')).toHaveCount(0)
      await once('approve', () =>
        transition(
          manager,
          'Travel',
          'Submitted',
          'approve',
          'Approved',
          '22000',
        ),
      )
      const funds = { ...scope, parent: '#Travel' }
      await create(finance, 'releases', 'Advance', {
        ...funds,
        amount: '22000',
      })
      await create(staff, 'expenses', 'Expense', {
        ...funds,
        amount: '20000',
        detail: 'Transport',
      })
      await once('reconcile', () =>
        transition(
          staff,
          'Travel',
          'Funds Released',
          'reconcile',
          'For Reconciliation',
        ),
      )
      await once('unbalanced', async () => {
        await visit(finance, paths.Travel)
        await click(finance, 'close')
        await finance.getByText(/Could not save/).waitFor()
        await visit(finance, paths.Travel)
        verify((await status(finance)) === 'For Reconciliation')
      })
      await create(finance, 'returns', 'Refund', { ...funds, amount: '2000' })
      await transition(
        finance,
        'Travel',
        'For Reconciliation',
        'close',
        'Closed',
      )
      const info = await detail(finance, 'Details').innerText()
      for (const [label, n] of Object.entries({
        Requested: 25000,
        Approved: 22000,
        Released: 22000,
        Expenses: 20000,
        Returned: 2000,
        'To reconcile': 0,
      }))
        verify(info.includes(label + ' ' + money(n)))
      await photo(finance, 'budget')
    },
    [8],
  )
  await stage(
    10,
    async () => {
      await create(finance, 'customer-orders', 'Order', {
        ...scope,
        amount: '350000',
      })
      await create(finance, 'billing', 'Invoice', {
        ...scope,
        parent: '#Order',
        due,
        amount: '350000',
      })
      await once('issue', () =>
        transition(finance, 'Invoice', 'Draft', 'issue', 'Issued'),
      )
      const payment = { ...scope, parent: '#Invoice', amount: '255000' }
      const keys = ['ReceiptA', 'ReceiptB']
      const posted = async () => {
        const found = []
        for (const k of keys)
          if (await locate(finance, 'collections', k)) found.push(k)
        return found
      }
      await once('race', async () => {
        const existing = await posted()
        if (existing.length || s.pending.race) {
          if (existing.length > 1) throw Error()
          console.log(
            'Interrupted collection attempt. Inspect both references. Never replay an uncertain race. Use a fresh run for new race evidence.',
          )
          throw new Blocked()
        }
        const other = await finance.context().newPage()
        try {
          const tabs = [finance, other]
          await Promise.all(
            tabs.map((p, i) => prepare(p, 'collections', keys[i], payment)),
          )
          await permit(
            finance,
            'Authorize two simultaneous PHP 255,000 synthetic collection attempts on ' +
              ref('Invoice') +
              '?',
          )
          s.pending.race = true
          snapshot()
          await Promise.all(tabs.map((p) => click(p, 'Save record')))
          const outcomes = await Promise.all(
            tabs.map(async (p, i) => {
              const err = p.getByText(/Could not save/),
                ok = p.getByRole('link', {
                  name: ref(keys[i]) + ' · ' + ref(keys[i]),
                  exact: true,
                })
              await ok.or(err).waitFor()
              return await ok.isVisible()
            }),
          )
          verify(outcomes.filter(Boolean).length === 1)
          const receipts = await posted()
          verify(
            receipts.length === 1 &&
              receipts[0] === keys[outcomes.indexOf(true)],
          )
          s.winner = receipts[0]
        } finally {
          await other.close()
        }
      })
      await once('duplicate', async () => {
        await prepare(finance, 'collections', s.winner, {
          ...payment,
          amount: '1',
        })
        await click(finance, 'Save record')
        await finance.getByText(/Could not save/).waitFor()
      })
      await visit(finance, paths.Invoice)
      await expect(detail(finance, 'Details')).toContainText(
        'Paid ' + money(255000) + ' · Outstanding ' + money(95000),
      )
      await photo(finance, 'invoice')
    },
    [5],
  )
  await stage(11, checkReports, [6, 7, 9, 10])
  await stage(
    12,
    async () => {
      await visit(staff, '/notifications')
      const messages = staff
        .locator('section')
        .filter({ hasText: ref('Travel') })
      await messages.first().waitFor()
      const unread = messages.getByRole('button', {
        name: 'Mark read',
        exact: true,
      })
      const before = await unread.count()
      verify(before > 0)
      await unread.first().click()
      await expect(unread).toHaveCount(before - 1, { timeout: 15000 })
      await visit(staff, '/notifications')
      verify((await unread.count()) === before - 1)
    },
    [9],
  )
  await stage(
    13,
    async () => {
      await visit(admin, paths.Travel)
      const history = admin
        .locator('details')
        .filter({ hasText: 'Activity history' })
      await history.locator('summary').click()
      for (const event of ['Submitted', 'Approved', 'Closed'])
        await expect(history).toContainText(event)
      const d = await grantPanel('site')
      const form = revokeForm(d)
      if (await form.count()) {
        admin.once('dialog', (dialog) =>
          dialog.message().startsWith('Confirm revoke?')
            ? dialog.accept()
            : dialog.dismiss(),
        )
        await click(form, 'revoke')
        await expect(form).toHaveCount(0, { timeout: 15000 })
      }
      await visit(site, paths.Orchid, 404)
      await visit(admin, '/users')
      await admin
        .locator('main p')
        .filter({ hasText: ' · ' + s.names.admin + ' · project_access' })
        .first()
        .waitFor()
    },
    [5, 6, 9],
  )
}
