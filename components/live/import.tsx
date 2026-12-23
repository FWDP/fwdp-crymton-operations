'use client'
import { useState } from 'react'
import { mutate } from '@/lib/live/actions'
import type { Workspace } from '@/lib/live/model'
const fields = {
  reference: 'Project reference',
  name: 'Scope of works',
  party: 'Company name',
  amount: 'Contract price',
  day: 'Start date',
  due: 'Target completion',
  category: 'Category',
  service: 'Service type',
}
export function ImportProjects({ d }: { d: Workspace }) {
  const [sheet, load] = useState<string[][]>([]),
    [map, set] = useState<Record<string, number>>({}),
    [message, report] = useState(''),
    [busy, wait] = useState(false)
  const seen = new Set(
    d.records
      .filter((r) => r.kind === 'projects')
      .map((r) => r.reference.trim().toLowerCase()),
  )
  const rows = sheet.slice(1).map((line, i) => {
    const data = Object.fromEntries(
      Object.keys(fields).map((k) => [k, line[map[k]]?.trim() || '']),
    )
    const errors = []
    const ref = data.reference.toLowerCase()
    if (!ref || seen.has(ref)) errors.push('missing or duplicate reference')
    seen.add(ref)
    if (!data.name) errors.push('missing project name')
    if (!/^\d+(\.\d{1,2})?$/.test(data.amount) || Number(data.amount) <= 0)
      errors.push('invalid amount')
    if (
      ![data.day, data.due].every(
        (v) =>
          /^\d{4}-\d\d-\d\d$/.test(v) &&
          Number.isFinite(Date.parse(v)) &&
          new Date(v).toISOString().startsWith(v),
      ) ||
      data.day > data.due
    )
      errors.push('invalid dates')
    const customer = d.records.filter(
      (r) =>
        r.kind === 'clients' &&
        !r.archived &&
        r.name.toLowerCase() === data.party.toLowerCase(),
    )
    if (customer.length !== 1) errors.push('unknown or ambiguous customer')
    const category = (service: boolean) =>
      d.categories.find(
        (c) =>
          c.active &&
          c.service === service &&
          c.name === data[service ? 'service' : 'category'],
      )
    if (!category(true) || !category(false))
      errors.push('unknown category or service')
    return {
      i: i + 2,
      errors,
      data,
      values: {
        ...data,
        kind: 'projects',
        progress: '0',
        op: 'create',
        party: customer[0]?.id,
        category: category(false)?.id || '',
        service: category(true)?.id || '',
      },
    }
  })
  async function save() {
    if (
      !window.confirm('Create ' + rows.length + ' projects in this workspace?')
    )
      return
    wait(true)
    const failed: number[] = []
    try {
      for (const r of rows) {
        const f = new FormData()
        for (const [k, v] of Object.entries(r.values)) f.set(k, v)
        if (await mutate(f)) failed.push(r.i)
      }
      report(
        'Created ' +
          (rows.length - failed.length) +
          ' of ' +
          rows.length +
          '. Failed rows: ' +
          (failed.join(', ') || 'none'),
      )
      load([])
    } catch {
      report(
        'Import interrupted. Refresh and check references before retrying.',
      )
    } finally {
      wait(false)
    }
  }
  return (
    <details>
      <summary>Import projects from Excel</summary>
      <p>
        Use an approved .xlsx file with headers on row one, ISO dates, existing
        customers and classifications. Physical progress starts at zero. Review
        every row before confirming.
      </p>
      <input
        aria-label="Project workbook"
        type="file"
        disabled={busy}
        accept=".xlsx"
        onChange={async (e) => {
          const file = e.target.files?.[0]
          load([])
          report('')
          if (!file || file.size > 2000000)
            return report('Choose an Excel file under 2 MB.')
          try {
            const { readSheet } = await import('read-excel-file/browser')
            const grid = (await readSheet(file)).map((line) =>
              line.map((v) =>
                v instanceof Date
                  ? v.toISOString().slice(0, 10)
                  : String(v ?? ''),
              ),
            )
            if (grid.length < 2 || grid.length > 101)
              return report('Use batches of 1 to 100 rows.')
            set(
              Object.fromEntries(
                Object.entries(fields).map(([k, title]) => [
                  k,
                  grid[0].findIndex(
                    (s) => s.trim().toLowerCase() === title.toLowerCase(),
                  ),
                ]),
              ),
            )
            load(grid)
          } catch {
            report('Could not read workbook.')
          }
        }}
      />
      {sheet.length > 0 && (
        <>
          <div className="tools">
            {Object.entries(fields).map(([k, title]) => (
              <label key={k}>
                {title}
                <select
                  disabled={busy}
                  value={map[k]}
                  onChange={(e) => set({ ...map, [k]: Number(e.target.value) })}
                >
                  <option value={-1}>Map column</option>
                  {sheet[0].map((v, i) => (
                    <option key={i} value={i}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          {rows.map((r) => (
            <p key={r.i}>
              Row {r.i} · {Object.values(r.data).join(' · ')} —{' '}
              {r.errors.join(', ') || 'Valid'}
            </p>
          ))}
          <button
            disabled={busy || rows.some((r) => r.errors.length > 0)}
            onClick={save}
          >
            Confirm import
          </button>
        </>
      )}
      <p
        className={message.endsWith('Failed rows: none') ? 'good' : ''}
        role={
          message && !message.endsWith('Failed rows: none') ? 'alert' : 'status'
        }
      >
        {busy ? 'Importing projects…' : message}
      </p>
    </details>
  )
}
