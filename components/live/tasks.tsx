import { Badge } from './feedback'
import { type Row, type Workspace, labels } from '@/lib/live/model'
import { useState } from 'react'

type Access = (permission: string) => boolean
export function taskFor(r: Row, me: string, can: Access, status: string) {
  const own = r.owner_id === me
  if (r.kind === 'projects' && status === 'Overdue')
    return 'Check project deadline'
  if (['purchase-requests', 'budgets'].includes(r.kind)) {
    if (own && can('submit') && ['Draft', 'Returned'].includes(status))
      return status === 'Returned' ? 'Revise request' : 'Finish draft'
    if (
      !own &&
      ['Submitted', 'Under Review'].includes(status) &&
      (can('review') || can('approve') || can('reject'))
    )
      return 'Review request'
    if (
      r.kind === 'purchase-requests' &&
      can('purchase') &&
      status === 'Approved'
    )
      return 'Create supplier order'
    if (r.kind === 'budgets') {
      if (can('release') && status === 'Approved') return 'Record release'
      if (own && status === 'Funds Released') return 'Check expenses'
      if (can('release') && status === 'For Reconciliation')
        return 'Review reconciliation'
    }
  }
  if (r.kind === 'purchase-orders' && can('purchase') && status === 'Ordered')
    return 'Monitor delivery'
  if (['billing', 'subcontractor-billing'].includes(r.kind)) {
    if (status === 'Draft' && can('bill') && own) return 'Check draft invoice'
    if (can('pay') && ['Overdue', 'Partially paid', 'Issued'].includes(status))
      return r.kind === 'billing' ? 'Follow up collection' : 'Review payment'
  }
}
export function Tasks({
  rows,
  me,
  can,
  status,
}: {
  rows: Row[]
  me: Workspace['me']
  can: Access
  status: (r: Row) => string
}) {
  const [expanded, toggle] = useState(false)
  const tasks = rows
    .flatMap((row) => {
      const state = status(row),
        task = taskFor(row, me.id, can, state)
      return task ? [{ row, task, state }] : []
    })
    .sort((a, b) => (a.row.due || '9999').localeCompare(b.row.due || '9999'))
  return (
    <section className="worklist">
      <h2>
        {me.role} · Tasks ({tasks.length})
      </h2>
      {!tasks.length && <p>No pending actions for the current filters.</p>}
      {tasks
        .slice(0, expanded ? tasks.length : 5)
        .map(({ row, task, state }) => (
          <a key={row.id} href={'/' + row.kind + '/' + row.id}>
            <strong>{task}</strong>
            <span>
              {labels[row.kind]} · {row.reference}
              {row.name !== row.reference ? ' · ' + row.name : ''}
            </span>
            <span>
              <Badge text={state} />
              {row.due && ' · ' + row.due}
            </span>
          </a>
        ))}
      {tasks.length > 5 && (
        <button onClick={() => toggle(!expanded)}>
          {expanded ? 'Show fewer' : 'Show all tasks'}
        </button>
      )}
    </section>
  )
}
