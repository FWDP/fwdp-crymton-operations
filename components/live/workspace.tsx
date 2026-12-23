'use client'
import { workbook, csv } from '@/lib/download'
import { Tasks } from './tasks'
import { Guide } from './guide'
import { ImportProjects } from './import'
import Link from 'next/link'
import Image from 'next/image'
import { useState } from 'react'
import { Menu } from 'lucide-react'
import { Feedback, Badge } from './feedback'
import { AuthButton } from './pending'
const groups: Record<string, string[]> = {
  'Project management': ['projects', 'clients'],
  Procurement: ['suppliers', 'purchase-requests', 'purchase-orders'],
  Subcontracting: [
    'subcontractors',
    'assignments',
    'personnel-allocations',
    'subcontractor-billing',
    'subcontractor-payments',
  ],
  'Billing & collections': ['customer-orders', 'billing', 'collections'],
  'Budget & expenses': ['budgets', 'releases', 'expenses', 'returns'],
  'Finance & reports': ['accounting', 'reports'],
  'Support & access': [
    'notifications',
    'help',
    'users',
    'settings',
    'password',
  ],
}
import { auth } from '@/lib/live/actions'
import {
  modules,
  labels,
  createRight,
  peso,
  today,
  sum,
  type Workspace,
  type Row,
} from '@/lib/live/model'
import { Form, Editor, Admin, Evidence, Progress } from './forms'

export function Live({
  data: d,
  page,
  id,
}: {
  data: Workspace
  page: string
  id?: string
}) {
  const admin = d.me.role === 'Administrator',
    can = (right: string) => admin || d.permissions.includes(right)
  const available = modules(can)
  const nav = [
    'dashboard',
    ...(can('finance') ? ['accounting'] : []),
    ...available,
    'reports',
    'notifications',
    'help',
    ...(admin ? ['users', 'settings'] : []),
    'password',
  ]
  const [menu, setMenu] = useState(false)
  const [query, search] = useState(''),
    [from, start] = useState(''),
    [to, end] = useState(''),
    [filter, choose] = useState(''),
    [editing, edit] = useState(false),
    [reviewNote, note] = useState('')
  const byId = new Map(d.records.map((r) => [r.id, r]))
  const find = (key: string) => byId.get(key)
  const row = id ? find(id) : undefined
  const active = d.records.filter((r) => !r.archived)
  const links = new Map<string, Row[]>()
  for (const child of active) {
    for (const key of [child.parent, child.project, child.party]) {
      if (!key) continue
      const list = links.get(key) || []
      list.push(child)
      links.set(key, list)
    }
  }
  const related = (r: Row) => links.get(r.id) || []
  const value = (r: Row, k: string) =>
    sum(
      related(r).filter(
        (x) => x.parent === r.id && x.kind === k && x.status !== 'Voided',
      ),
    )
  const balance = (r: Row) =>
    Math.round(
      100 *
        (r.amount -
          value(
            r,
            r.kind === 'billing' ? 'collections' : 'subcontractor-payments',
          )),
    ) / 100
  const bill = (r: Row) => ['billing', 'subcontractor-billing'].includes(r.kind)
  function status(r: Row) {
    if (r.archived) return 'Archived'
    if (bill(r) && r.status === 'Issued') {
      if (!balance(r)) return 'Paid'
      if (r.due && r.due < today()) return 'Overdue'
      if (balance(r) < r.amount) return 'Partially paid'
    }
    if (r.kind === 'projects' && !r.completed && r.due < today())
      return 'Overdue'
    return r.status
  }
  // Commitments and actual spend. Allocations, settlement and cash
  // movements do not add a second cost to the project.
  function financials(r: Row) {
    if (
      r.kind !== 'projects' ||
      !can('finance') ||
      !(can('procurement') || can('order_summary')) ||
      !r.amount
    )
      return null
    const costs = sum(
      related(r).filter(
        (x) =>
          x.project === r.id &&
          ((x.kind === 'purchase-orders' &&
            ['Ordered', 'Delivered'].includes(x.status)) ||
            (x.kind === 'assignments' && x.status === 'Active') ||
            (x.kind === 'expenses' && x.status === 'Posted')),
      ),
    )
    return { costs, profit: Math.round((r.amount - costs) * 100) / 100 }
  }
  function summary(r: Row) {
    if (r.kind === 'budgets') {
      const released = value(r, 'releases'),
        spent = value(r, 'expenses'),
        returned = value(r, 'returns'),
        remaining = Math.round((released - spent - returned) * 100) / 100
      return (
        'Requested ' +
        peso(r.amount) +
        ' · Approved ' +
        peso(r.approved || 0) +
        ' · Released ' +
        peso(released) +
        ' · Unreleased ' +
        peso((r.approved || 0) - released) +
        ' · Expenses ' +
        peso(spent) +
        ' · Returned ' +
        peso(returned) +
        ' · To reconcile ' +
        peso(remaining) +
        (remaining < 0 ? ' · Review overspend' : '')
      )
    }
    if (bill(r) && r.status === 'Issued')
      return (
        'Paid ' +
        peso(r.amount - balance(r)) +
        ' · Outstanding ' +
        peso(balance(r))
      )
    if (r.kind === 'projects' || r.kind === 'assignments') {
      const entries = related(r),
        project = r.kind === 'projects'
      const issued = entries.filter(
        (x) =>
          x.kind === (project ? 'billing' : 'subcontractor-billing') &&
          x.status === 'Issued',
      )
      const billed = sum(issued),
        paid = sum(
          issued.flatMap((x) =>
            related(x).filter(
              (y) =>
                ['collections', 'subcontractor-payments'].includes(y.kind) &&
                y.status !== 'Voided',
            ),
          ),
        )
      const totals = financials(r)
      const days = (date: string) =>
        Math.round((Date.parse(date) - Date.parse(r.day)) / 86400000)
      return (
        (project
          ? r.progress +
            '% physical · ' +
            Math.max(0, days(r.completed || today())) +
            ' of ' +
            days(r.due) +
            ' days'
          : 'Personnel ' + peso(value(r, 'personnel-allocations'))) +
        (can('finance')
          ? ' · Billed ' +
            peso(billed) +
            ' · Paid ' +
            peso(paid) +
            ' · Outstanding ' +
            peso(billed - paid) +
            ' · Unbilled ' +
            peso(r.amount - billed) +
            (totals
              ? ' · Direct costs ' +
                peso(totals.costs) +
                ' · Gross profit before overhead and taxes ' +
                peso(totals.profit)
              : '')
          : '')
      )
    }
    return r.detail || ''
  }
  function report(r: Row) {
    const project = r.kind === 'projects' ? r : find(r.project)
    const totals = financials(r)
    return {
      Module: labels[r.kind],
      Reference: r.reference,
      Name: r.name,
      Project: project?.name || '',
      Company: find(project?.party || '')?.name || '',
      Counterparty:
        r.kind !== 'projects'
          ? find(r.party || find(r.parent)?.party || '')?.name || ''
          : '',
      'Issued to': r.snapshot?.counterparty || '',
      Related: find(r.parent)?.reference || '',
      Date: r.day,
      Due: r.due || '',
      Status: status(r),
      Stage:
        r.kind === 'projects'
          ? r.completed
            ? 'Completed'
            : d.updates.find((u) => u.project === r.id)?.stage || 'Active'
          : '',
      PHP: r.amount == null ? '' : Number(r.amount),
      Details: summary(r),
      'Direct costs (PHP)': totals?.costs ?? '',
      'Gross profit (PHP)': totals?.profit ?? '',
      'Outstanding (PHP)': bill(r) && r.status === 'Issued' ? balance(r) : '',
      Personnel:
        r.contact ||
        d.profiles.find((p) => p.id === r.owner_id)?.name ||
        'Workspace member',
      Notes: r.notes || '',
      Category: d.categories.find((c) => c.id === r.category)?.name || '',
      Service: d.categories.find((c) => c.id === r.service)?.name || '',
      Completed: r.completed || '',
      Description: r.detail || '',
      Contact: [r.phone, r.email].filter(Boolean).join(' · '),
    }
  }
  function columns(r: Row) {
    const info = report(r)
    const {
      Reference,
      Module,
      Status,
      Date,
      Due,
      Project,
      Company,
      PHP,
      Details,
    } = info
    if (page === 'reports')
      return {
        Reference,
        ...Object.fromEntries(
          Object.entries(info).filter(
            ([k]) => k !== 'Reference' && k !== 'Name',
          ),
        ),
      }
    if (['clients', 'suppliers', 'subcontractors'].includes(page) && !id)
      return {
        Reference,
        Status,
        Contact: r.contact,
        Phone: r.phone,
        Email: r.email,
        Address: r.detail,
      }
    if (page === 'projects' && !id)
      return {
        Reference,
        Company,
        Status,
        Stage: info.Stage,
        Due,
        Details,
        Personnel: r.contact,
      }
    return {
      Reference,
      Module,
      Status,
      Project,
      Company,
      Date,
      Due,
      PHP,
      Details,
    }
  }
  const matches = (r: Row) =>
    (!from || r.day >= from) &&
    (!to || r.day <= to) &&
    (!filter || r.kind === filter) &&
    Object.values(report(r))
      .join(' ')
      .toLowerCase()
      .includes(query.toLowerCase())
  const dashboard = ['dashboard', 'accounting', 'reports'].includes(page)
  const rows = (
    row
      ? related(row)
      : active.filter((r) =>
          dashboard
            ? page !== 'accounting' ||
              [
                'projects',
                'billing',
                'collections',
                'subcontractor-billing',
                'subcontractor-payments',
                'purchase-orders',
                'budgets',
                'releases',
                'expenses',
                'returns',
                'customer-orders',
              ].includes(r.kind)
            : r.kind === page,
        )
  ).filter(matches)
  const link = (r: Row) => (
    <a
      aria-label={r.reference + ' · ' + r.name}
      href={'/' + r.kind + '/' + r.id}
    >
      {r.reference}
      {r.reference !== r.name && ' · ' + r.name}
    </a>
  )
  async function download(asCsv: boolean) {
    const name = 'CRYMTON-' + today()
    const data = rows.map(report)
    if (asCsv) return csv(name, data)
    await workbook(name, [{ sheet: 'CRYMTON', rows: data }])
  }
  function actions(r: Row) {
    const own = r.owner_id === d.me.id,
      request = ['budgets', 'purchase-requests'].includes(page)
    const button = (op: string) => (
      <Form key={op} op={op} id={r.id} revision={r.revision}>
        {op === 'approve' && page === 'budgets' && (
          <label>
            Approved PHP
            <input
              name="approved"
              type="number"
              step=".01"
              min=".01"
              defaultValue={r.amount}
            />
          </label>
        )}
        {request && <input type="hidden" name="comment" value={reviewNote} />}
      </Form>
    )
    return (
      <>
        {['Draft', 'Returned', 'Active', 'Completed'].includes(r.status) &&
          (can(createRight[page]) ||
            (page === 'projects' && can('edit_project'))) &&
          (!request || own || admin) && (
            <button
              className={editing ? 'secondary' : ''}
              onClick={() => edit(!editing)}
            >
              {editing ? 'Cancel' : 'Edit'}
            </button>
          )}
        {admin &&
          ((bill(r) && r.status === 'Issued' && balance(r) === r.amount) ||
            (['collections', 'subcontractor-payments'].includes(page) &&
              r.status === 'Posted')) && (
            <details>
              <summary>Correct transaction</summary>
              <Form
                op="void"
                id={r.id}
                revision={r.revision}
                label="Void permanently"
              >
                <label>
                  Reason
                  <input name="comment" required minLength={5} />
                </label>
              </Form>
            </details>
          )}
        {admin &&
          ['projects', 'suppliers', 'clients', 'subcontractors'].includes(
            page,
          ) &&
          button('archive')}
        {request &&
          own &&
          can('submit') &&
          ['Draft', 'Returned'].includes(r.status) &&
          button('submit')}
        {request &&
          !own &&
          ['Submitted', 'Under Review'].includes(r.status) &&
          ['review', 'approve', 'reject'].some(can) && (
            <div className="decision">
              <label>
                Review notes
                <input
                  value={reviewNote}
                  onChange={(event) => note(event.target.value)}
                  placeholder="Optional comment for the activity history"
                />
              </label>
              <div>
                {['approve', 'review', 'return', 'reject']
                  .filter((op) => can(op === 'return' ? 'review' : op))
                  .map(button)}
              </div>
            </div>
          )}
        {page === 'purchase-requests' &&
          r.status === 'Approved' &&
          can('purchase') && (
            <details>
              <summary>Convert to supplier PO</summary>
              <Editor
                k="purchase-orders"
                d={d}
                source={r}
                done={() => edit(false)}
              />
            </details>
          )}
        {page === 'purchase-orders' &&
          r.status === 'Ordered' &&
          can('purchase') &&
          button('deliver')}
        {bill(r) && r.status === 'Draft' && can('bill') && button('issue')}
        {page === 'budgets' &&
          r.status === 'Funds Released' &&
          (own || can('release')) &&
          button('reconcile')}
        {page === 'budgets' &&
          r.status === 'For Reconciliation' &&
          can('release') &&
          button('close')}
      </>
    )
  }
  const unread = d.messages.filter((m) => !m.seen).length
  const entry = (k: string) => (
    <a key={k} aria-current={page === k ? 'page' : undefined} href={'/' + k}>
      {labels[k]}
      {k === 'notifications' && unread > 0 ? ' (' + unread + ')' : ''}
    </a>
  )
  const logo = (
    <Image
      src="/crymton.png"
      alt="CRYMTON Comtech Sales and Services"
      width={175}
      height={51}
      unoptimized
    />
  )
  return (
    <div className="live shell">
      <Feedback>
        <aside>
          {logo}
          <button
            className="menu"
            aria-controls="modules"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            <Menu size={18} /> Menu
          </button>
          <nav
            id="modules"
            aria-label="Workspace"
            className={menu ? 'expanded' : ''}
          >
            {entry('dashboard')}
            {Object.entries(groups).map(([name, keys]) => {
              const visible = keys.filter((k) => nav.includes(k))
              return visible.length ? (
                <details
                  key={name}
                  open={
                    visible.includes(page) ||
                    keys.includes('projects') ||
                    keys.includes('reports') ||
                    visible.length === 1
                  }
                >
                  <summary>{name}</summary>
                  {visible.map(entry)}
                </details>
              ) : null
            })}
          </nav>
          <small>Powered by FWDP</small>
        </aside>
        <main>
          <header>
            <div>
              {d.org?.name}
              <br />
              {d.me.name} · {d.me.role}
            </div>
            <form action={auth}>
              <AuthButton value="logout">Sign out</AuthButton>
            </form>
          </header>
          <h1>
            <a href={'/' + page}>{labels[page]}</a>
            {row && ' / ' + row.reference}
          </h1>
          {['settings', 'users'].includes(page) ? (
            <Admin d={d} page={page} />
          ) : page === 'help' ? (
            <>
              <p>
                Sign in with your invited email and password. Use Change
                password after accepting an invitation. Opening a record is
                read-only until you choose an action.
              </p>
              <Guide pages={nav} can={can} />
              {available.map((k) => (
                <details key={k}>
                  <summary>{labels[k]}</summary>
                  <p>
                    Open <a href={'/' + k}>{labels[k]}</a>. Search by reference,
                    company, project or status. Select a reference for history
                    and related records.{' '}
                    {can(createRight[k])
                      ? 'Choose New record to open the form. Leave without saving to practice.'
                      : ''}
                  </p>
                  {['budgets', 'purchase-requests'].includes(k) && (
                    <p>
                      The requester saves a draft and selects Submit. A
                      different authorized reviewer can review, approve, reject
                      or return it.{' '}
                      {k === 'budgets'
                        ? 'Finance records releases separately. Enter expenses against released funds, then reconcile. Finance can close when expenses plus returns equal releases.'
                        : 'An approved request can be converted once to a supplier PO.'}
                    </p>
                  )}
                  {['billing', 'subcontractor-billing'].includes(k) && (
                    <p>
                      Check the draft before Issue. Record each payment
                      separately against the issued reference.
                    </p>
                  )}
                </details>
              ))}
              <p>
                Use <Link href="/reports">Reports</Link> to filter by date and
                module.{' '}
                {can('export') &&
                  'Export the filtered rows using Excel or CSV.'}
              </p>
            </>
          ) : page === 'notifications' ? (
            <>
              <Form op="preference" label="Save preference">
                <label>
                  <input
                    type="checkbox"
                    defaultChecked={d.me.email_enabled}
                    name="enabled"
                  />{' '}
                  Operational email
                </label>
              </Form>
              <Form op="read" label="Mark all as read" />
              {d.messages.length === 0 && <p>No notifications yet.</p>}
              {d.messages.map((m) => (
                <section key={m.id}>
                  {find(m.document) && link(find(m.document)!)} · {m.event}
                  {!m.seen && (
                    <Form op="read" id={String(m.id)} label="Mark read" />
                  )}
                </section>
              ))}
            </>
          ) : (
            <>
              {row ? (
                <section>
                  <h2>
                    {row.name === row.reference ? 'Record overview' : row.name}
                  </h2>
                  <dl>
                    {Object.entries(report(row)).map(
                      ([k, v]) =>
                        v !== '' &&
                        k !== 'Name' &&
                        !(k === 'Project' && row.kind === 'projects') &&
                        !(k === 'Description' && v === summary(row)) &&
                        !k.endsWith('(PHP)') && (
                          <div
                            key={k}
                            className={k === 'Details' ? 'summary-line' : ''}
                          >
                            <dt>{k}</dt>
                            <dd>
                              {k === 'Status' ? (
                                <Badge text={String(v)} />
                              ) : k === 'PHP' ? (
                                peso(Number(v))
                              ) : (
                                v
                              )}
                            </dd>
                          </div>
                        ),
                    )}
                  </dl>
                  {d.items
                    .filter((i) => i.document === id)
                    .map((i, n) => (
                      <p key={n}>
                        {i.description} · {i.quantity} {i.unit} ×{' '}
                        {peso(i.price)}
                      </p>
                    ))}
                  {!row.archived && actions(row)}
                  {page === 'projects' &&
                    !row.archived &&
                    !row.completed &&
                    can('edit_project') && (
                      <Progress key={row.revision} row={row} />
                    )}
                  {['budgets', 'expenses'].includes(row.kind) && (
                    <Evidence d={d} row={row} />
                  )}
                  <details>
                    <summary>Activity history</summary>
                    {d.history
                      .filter((h) => h.document === id)
                      .map((h, i) => (
                        <p key={i}>
                          {new Date(h.occurred).toLocaleString('en-PH', {
                            timeZone: 'Asia/Manila',
                          })}{' '}
                          · <Badge text={h.status} /> ·{' '}
                          {d.profiles.find((p) => p.id === h.actor)?.name ||
                            'Workspace member'}{' '}
                          {h.amount && peso(h.amount)} {h.notes}
                        </p>
                      ))}
                  </details>
                </section>
              ) : (
                !dashboard &&
                createRight[page] &&
                can(createRight[page]) && (
                  <button
                    className={editing ? 'secondary' : ''}
                    onClick={() => edit(!editing)}
                  >
                    {editing ? 'Cancel' : 'New record'}
                  </button>
                )
              )}
              {admin && page === 'projects' && !row && <ImportProjects d={d} />}
              {editing && (
                <Editor k={page} row={row} d={d} done={() => edit(false)} />
              )}
              {row && <h2>Related records</h2>}
              {dashboard && (
                <p className="scope">
                  Accessible projects · Filter by record date and module.
                  Project balances include all linked activity.{' '}
                  {page === 'dashboard' && (
                    <Link href="/notifications">
                      {unread} unread notifications
                    </Link>
                  )}
                </p>
              )}
              {from && to && from > to && (
                <p role="alert">
                  Choose an end date on or after the start date.
                </p>
              )}
              <div className="tools">
                <input
                  type="search"
                  placeholder="Search records or status"
                  aria-label="Search"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
                {dashboard && (
                  <select
                    aria-label="Module"
                    onChange={(e) => choose(e.target.value)}
                  >
                    <option value="">All modules</option>
                    {available.map((k) => (
                      <option key={k} value={k}>
                        {labels[k]}
                      </option>
                    ))}
                  </select>
                )}
                <label>
                  From
                  <input type="date" onChange={(e) => start(e.target.value)} />
                </label>
                <label>
                  To
                  <input type="date" onChange={(e) => end(e.target.value)} />
                </label>
                {can('export') && rows.length > 0 && (
                  <>
                    <button onClick={() => download(false)}>Excel</button>
                    <button onClick={() => download(true)}>CSV</button>
                    <button onClick={() => window.print()}>Print</button>
                  </>
                )}
              </div>
              {['dashboard', 'accounting'].includes(page) && (
                <Tasks rows={rows} me={d.me} can={can} status={status} />
              )}
              {dashboard && (
                <div className="metrics">
                  {available.map((k) => {
                    const group = rows.filter((r) => r.kind === k)
                    if (!group.length) return null
                    const amounts = group.filter(
                      (r) => !['Draft', 'Voided'].includes(r.status),
                    )
                    return (
                      <section key={k}>
                        <a href={'/' + k}>{labels[k]}</a>
                        <h2>
                          {group.length}{' '}
                          {group.some((r) => r.amount) &&
                            ' · ' + peso(sum(amounts))}
                        </h2>
                        {[...new Set(group.map(status))].map((s) => (
                          <span key={s}>
                            <Badge text={s} />{' '}
                            {group.filter((r) => status(r) === s).length}{' '}
                          </span>
                        ))}
                        {k === 'projects' &&
                          group.every((r) => financials(r)) && (
                            <p>
                              Direct costs{' '}
                              {peso(
                                group.reduce(
                                  (n, r) => n + financials(r)!.costs,
                                  0,
                                ),
                              )}
                              <br />
                              Gross profit before overhead and taxes{' '}
                              {peso(
                                group.reduce(
                                  (n, r) => n + financials(r)!.profit,
                                  0,
                                ),
                              )}
                            </p>
                          )}
                        {k === 'budgets' && (
                          <p>
                            Awaiting release{' '}
                            {peso(
                              group
                                .filter((r) =>
                                  ['Approved', 'Funds Released'].includes(
                                    r.status,
                                  ),
                                )
                                .reduce(
                                  (n, r) =>
                                    n + r.approved - value(r, 'releases'),
                                  0,
                                ),
                            )}
                          </p>
                        )}
                        {bill(group[0]) && (
                          <p>
                            Outstanding{' '}
                            {peso(amounts.reduce((n, r) => n + balance(r), 0))}
                          </p>
                        )}
                      </section>
                    )
                  })}
                </div>
              )}
              {!rows.length ? (
                <section>No matching records.</section>
              ) : (
                <div
                  className="scroll"
                  role="region"
                  tabIndex={0}
                  aria-label="Records"
                >
                  <table>
                    <thead>
                      <tr>
                        {Object.keys(columns(rows[0])).map((k) => (
                          <th
                            key={k}
                            className={k === 'PHP' ? 'money' : undefined}
                          >
                            {k}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.id}>
                          {Object.entries(columns(r)).map(([k, v]) => (
                            <td
                              key={k}
                              className={k === 'PHP' ? 'money' : undefined}
                            >
                              {k === 'Status' ? (
                                <Badge text={String(v)} />
                              ) : k === 'Reference' ? (
                                link(r)
                              ) : k === 'PHP' && r.amount ? (
                                peso(r.amount)
                              ) : (
                                v
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </main>
      </Feedback>
    </div>
  )
}
