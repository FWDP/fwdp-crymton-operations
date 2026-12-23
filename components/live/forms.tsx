'use client'
import { Notify, Badge } from './feedback'
import { useRouter } from 'next/navigation'
import { useContext, useState, type ReactNode } from 'react'
import { mutate } from '@/lib/live/actions'
import {
  rights,
  labels,
  today,
  type Row,
  type Workspace,
} from '@/lib/live/model'
import { Button } from '@/components/ui/button'
export function Form({
  op,
  children,
  id,
  revision,
  label,
  done,
}: {
  op: string
  children?: ReactNode
  id?: string
  revision?: number
  label?: string
  done?: () => void
}) {
  const notify = useContext(Notify)
  const destructive = ['void', 'archive', 'reject', 'revoke'].includes(op)
  const [error, set] = useState(''),
    [busy, wait] = useState(false)
  return (
    <form
      data-operation={op}
      aria-busy={busy}
      onSubmit={async (e) => {
        e.preventDefault()
        if (busy) return
        const form = e.currentTarget
        if (
          (destructive ||
            op === 'role' ||
            (op === 'profile' &&
              !form
                .querySelector('[name=active]')
                ?.matches(':checked,[type=hidden]'))) &&
          !window.confirm(
            'Confirm ' +
              (label || op) +
              '? This changes access or record status.',
          )
        )
          return
        notify('')
        set('')
        wait(true)
        try {
          const err = await mutate(new FormData(form))
          set(err || '')
          if (!err) {
            const kind =
              form.querySelector<HTMLInputElement>('[name=kind]')?.value
            const messages: Record<string, string> = {
              approve: 'Request approved.',
              submit: 'Request submitted.',
              review: 'Review started.',
              reject: 'Request rejected.',
              return: 'Request returned for revision.',
              close: 'Reconciliation closed.',
              invite: 'Invitation sent.',
              read: 'Marked as read.',
              reconcile: 'Submitted for reconciliation.',
              deliver: 'Delivery recorded.',
              issue: 'Invoice issued.',
              revoke: 'Project access removed.',
              grant: 'Project access assigned.',
            }
            notify(
              messages[op] ||
                (['collections', 'subcontractor-payments'].includes(kind || '')
                  ? 'Payment recorded successfully.'
                  : 'Record saved successfully.'),
            )
            done?.()
            if (!id) form.reset()
          }
        } catch {
          set('Connection lost. Refresh to check whether the record was saved.')
        } finally {
          wait(false)
        }
      }}
    >
      <input type="hidden" name="op" value={op} />
      {id && <input type="hidden" name="id" value={id} />}
      {revision && <input type="hidden" name="revision" value={revision} />}
      {children}
      <Button
        aria-label={label || op}
        className={destructive ? 'danger' : ''}
        disabled={busy}
      >
        {busy ? (
          <span role="status" className="processing">
            Saving record…
          </span>
        ) : (
          label || op
        )}
      </Button>
      {error && <span role="alert">{error}</span>}
    </form>
  )
}
export function Admin({ d, page }: { d: Workspace; page: string }) {
  const roles = (role?: string) => (
    <label>
      Role
      <select name="role" defaultValue={role || 'Requesting Personnel'}>
        {d.roles.map((r) => (
          <option key={r.name}>{r.name}</option>
        ))}
      </select>
    </label>
  )
  const projects = d.records.filter((r) => r.kind === 'projects' && !r.archived)
  if (page === 'settings')
    return (
      <>
        <Form op="organization" label="Update company">
          {(['name', 'address', 'phone', 'email'] as const).map((k) => (
            <label key={k}>
              {k}
              <input
                required={k === 'name'}
                name={k}
                defaultValue={d.org[k] || ''}
              />
            </label>
          ))}
        </Form>
        <h2>Project categories & services</h2>
        {[
          { id: '', name: '', active: true, service: false },
          ...d.categories,
        ].map((c) => (
          <Form
            key={c.id}
            op="category"
            label={c.id ? 'Update' : 'Add'}
            id={c.id}
          >
            <input
              aria-label="Category name"
              required
              name="name"
              defaultValue={c.name}
            />
            <label>
              <input
                name="service"
                type="checkbox"
                defaultChecked={c.service}
              />{' '}
              Service
            </label>
            <label>
              <input name="active" type="checkbox" defaultChecked={c.active} />{' '}
              Active
            </label>
          </Form>
        ))}
      </>
    )
  return (
    <>
      <h2>Invite employee</h2>
      <Form op="invite">
        <label>
          Full name
          <input name="name" required placeholder="Full name" />
        </label>
        <label>
          Email
          <input required type="email" name="email" placeholder="Email" />
        </label>
        {roles()}
      </Form>
      {d.profiles.map((p) => (
        <details key={p.id}>
          <summary>
            {p.name} · {p.role} ·{' '}
            <Badge text={p.active ? 'Active' : 'Inactive'} />
          </summary>
          <Form op="profile" id={p.id} label="Update profile">
            <input
              aria-label="Employee name"
              name="name"
              required
              defaultValue={p.name}
            />
            {p.id === d.me.id ? (
              <input type="hidden" name="role" value={p.role} />
            ) : (
              roles(p.role)
            )}
            <label>
              {p.id === d.me.id ? (
                <input name="active" type="hidden" value="1" />
              ) : (
                <input
                  name="active"
                  type="checkbox"
                  defaultChecked={p.active}
                />
              )}{' '}
              Active
            </label>
          </Form>
          <Form op="grant" id={p.id} label="Assign project">
            <select required aria-label="Assign project" name="project">
              {projects.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </Form>
          {d.access
            .filter((a) => a.person === p.id)
            .map((a) => (
              <Form key={a.project} op="revoke" id={p.id}>
                {projects.find((r) => r.id === a.project)?.name}
                <input type="hidden" name="project" value={a.project} />
              </Form>
            ))}
        </details>
      ))}
      <h2>Role permissions</h2>
      {d.roles
        .filter((r) => r.name !== 'Administrator')
        .map((r) => (
          <details key={r.name}>
            <summary>{r.name}</summary>
            <Form op="role" label="Save permissions">
              <input type="hidden" name="name" value={r.name} />
              {rights.map((x) => (
                <label key={x}>
                  <input
                    type="checkbox"
                    name="rights"
                    value={x}
                    defaultChecked={r.rights.includes(x)}
                  />
                  {x.replaceAll('_', ' ')}
                </label>
              ))}
            </Form>
          </details>
        ))}
      <h2>Recent activity</h2>
      {d.audit.map((a, i) => (
        <p key={i}>
          {new Date(a.occurred).toLocaleString('en-PH', {
            timeZone: 'Asia/Manila',
          })}{' '}
          · {d.profiles.find((p) => p.id === a.actor)?.name || 'System'} ·{' '}
          {a.entity}
        </p>
      ))}
    </>
  )
}
const parents: Record<string, string> = {
  'purchase-orders': 'purchase-requests',
  billing: 'customer-orders',
  collections: 'billing',
  'subcontractor-billing': 'assignments',
  'personnel-allocations': 'assignments',
  'subcontractor-payments': 'subcontractor-billing',
  expenses: 'budgets',
  releases: 'budgets',
  returns: 'budgets',
  budgets: 'purchase-orders',
}
export function Editor({
  k,
  d,
  row,
  done,
  source,
}: {
  k: string
  d: Workspace
  row?: Row
  done: () => void
  source?: Row
}) {
  const [project, set] = useState(row?.project || source?.project || '')
  const [parent, link] = useState(row?.parent || source?.id || '')
  const lines = d.items.filter((i) => i.document === (row?.id || parent))
  const [count, resize] = useState(lines.length || 1)
  const directory = ['clients', 'suppliers', 'subcontractors'].includes(k),
    isProject = k === 'projects',
    order = k.startsWith('purchase-')
  const input = (
    key: keyof Row,
    title: string,
    type = 'text',
    required = true,
  ) => (
    <label>
      {title}
      <input
        required={required}
        name={key}
        type={type}
        min={type === 'number' ? (key === 'progress' ? 0 : 0.01) : undefined}
        max={key === 'progress' ? 100 : undefined}
        step={type === 'number' ? (key === 'progress' ? 1 : 0.01) : undefined}
        defaultValue={String(row?.[key] ?? (key === 'day' ? today() : ''))}
      />
    </label>
  )
  function select(
    key: 'party' | 'parent' | 'project',
    kind: string,
    optional = false,
  ) {
    const eligible: Record<string, string[]> = {
      'purchase-orders': ['Approved'],
      collections: ['Issued'],
      'subcontractor-payments': ['Issued'],
      releases: ['Approved', 'Funds Released'],
      expenses: ['Funds Released', 'For Reconciliation'],
      returns: ['Funds Released', 'For Reconciliation'],
    }
    const choices = d.records.filter(
      (r) =>
        !r.archived &&
        (r.kind === kind ||
          (k === 'budgets' &&
            key === 'parent' &&
            r.kind === 'purchase-requests')) &&
        (key !== 'parent' ||
          (r.project === project &&
            (!eligible[k] || eligible[k].includes(r.status)) &&
            (k !== 'expenses' ||
              d.me.role === 'Administrator' ||
              r.owner_id === d.me.id))),
    )
    return (
      <label>
        {labels[kind]}
        <select
          name={key}
          required={!optional}
          value={
            key === 'project' ? project : key === 'parent' ? parent : undefined
          }
          defaultValue={key === 'party' ? row?.party : undefined}
          onChange={(e) => {
            if (key === 'project') {
              set(e.target.value)
              link('')
            }
            if (key === 'parent') {
              link(e.target.value)
              resize(
                d.items.filter((i) => i.document === e.target.value).length ||
                  1,
              )
            }
          }}
        >
          <option value="">Select {optional ? '(optional)' : ''}</option>
          {choices.map((r) => (
            <option key={r.id} value={r.id}>
              {r.reference}
              {r.name === r.reference ? '' : ' · ' + r.name}
            </option>
          ))}
        </select>
      </label>
    )
  }
  return (
    <Form
      op={row ? 'edit' : 'create'}
      id={row?.id}
      revision={row?.revision}
      done={done}
      label="Save record"
    >
      <input name="kind" type="hidden" value={k} />
      {input('reference', k === 'expenses' ? 'Receipt reference' : 'Reference')}
      {input(
        'name',
        directory
          ? 'Company name'
          : k === 'personnel-allocations'
            ? 'Personnel'
            : 'Name or purpose',
      )}
      {!directory && !isProject && select('project', 'projects')}
      {isProject && select('party', 'clients')}
      {k === 'assignments' && select('party', 'subcontractors')}
      {k === 'purchase-orders' && select('party', 'suppliers')}
      {parents[k] &&
        select(
          'parent',
          parents[k],
          ['billing', 'budgets', 'purchase-orders'].includes(k),
        )}
      {input('day', isProject ? 'Start' : 'Date', 'date')}
      {!directory &&
        input(
          'due',
          k === 'projects' ? 'Target completion' : 'Due or required date',
          'date',
          ['projects', 'billing', 'budgets'].includes(k),
        )}
      {directory && (
        <>
          {input('contact', 'Contact person', 'text', false)}
          {input('phone', 'Phone', 'tel', false)}
          {input('email', 'Email', 'email', false)}
        </>
      )}
      {isProject && (
        <>
          {(['category', 'service'] as const).map((key) => (
            <label key={key}>
              {key}
              <select name={key} required defaultValue={row?.[key]}>
                {d.categories
                  .filter(
                    (c) =>
                      c.service === (key === 'service') &&
                      (c.active || c.id === row?.[key]),
                  )
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </label>
          ))}
          {input('progress', 'Physical progress (%)', 'number')}
          {input('completed', 'Actual completion', 'date', false)}
          {input('contact', 'Responsible personnel', 'text', false)}
        </>
      )}
      {k === 'billing' ? (
        <label>
          Billing type
          <select name="detail" defaultValue={row?.detail}>
            <option>Down payment</option>
            <option>Progress billing</option>
            <option>Final billing</option>
          </select>
        </label>
      ) : (
        input(
          'detail',
          directory
            ? 'Address'
            : isProject
              ? 'Site'
              : k === 'releases'
                ? 'Release method'
                : ['budgets', 'expenses'].includes(k)
                  ? 'Expense category'
                  : 'Description',
          'text',
          k === 'budgets',
        )
      )}
      {!directory &&
        !order &&
        (!isProject ||
          d.me.role === 'Administrator' ||
          d.permissions.includes('finance')) &&
        input(
          'amount',
          isProject ? 'Contract value (PHP)' : 'Amount (PHP)',
          'number',
        )}
      {input('notes', 'Scope or notes', 'text', false)}
      {order && (
        <fieldset key={parent}>
          <legend>Goods or services</legend>
          {Array.from({ length: count }, (_, i) => (
            <div key={i}>
              {(['description', 'quantity', 'unit', 'price'] as const).map(
                (f) => (
                  <label key={f}>
                    {f}
                    <input
                      required
                      name={f}
                      defaultValue={lines[i]?.[f]}
                      type={
                        ['quantity', 'price'].includes(f) ? 'number' : 'text'
                      }
                      min={f === 'quantity' ? '0.001' : '0.01'}
                      step={f === 'quantity' ? '0.001' : '0.01'}
                    />
                  </label>
                ),
              )}
            </div>
          ))}
          <button type="button" onClick={() => resize(count + 1)}>
            + Add line
          </button>
          {count > 1 && (
            <button type="button" onClick={() => resize(count - 1)}>
              Remove last
            </button>
          )}
        </fieldset>
      )}
    </Form>
  )
}
export function Evidence({ d, row }: { d: Workspace; row: Row }) {
  const [busy, wait] = useState(false)
  const notify = useContext(Notify)
  const router = useRouter()
  const [message, set] = useState('')
  return (
    <section>
      <h2>Supporting documents</h2>
      {d.files.map((name, i) => (
        <p key={name}>
          <a href={'/api/evidence?path=' + row.id + '/' + name}>
            Download document {i + 1}
          </a>{' '}
          · {row.reference} (
          {name
            .split('.')
            .pop()
            ?.match(/^(pdf|jpg|jpeg|png)$/i)?.[0]
            .toUpperCase() || 'file'}
          )
        </p>
      ))}
      {row.owner_id === d.me.id &&
        ['Draft', 'Returned', 'Posted'].includes(row.status) && (
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              if (busy) return
              const form = e.currentTarget
              wait(true)
              set('')
              notify('')
              try {
                const result = await fetch('/api/evidence', {
                  method: 'POST',
                  body: new FormData(e.currentTarget),
                })
                if (result.ok) {
                  form.reset()
                  router.refresh()
                  notify('Document uploaded successfully.')
                } else set('Upload failed. Check file type, size and access.')
              } catch {
                set(
                  'Upload interrupted. Refresh and check documents before retrying.',
                )
              } finally {
                wait(false)
              }
            }}
          >
            <input name="id" type="hidden" value={row.id} />
            <label>
              PDF, JPG or PNG up to 5 MB
              <input
                required
                name="file"
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
              />
            </label>
            <button disabled={busy}>
              {busy ? (
                <span role="status" className="processing">
                  Uploading…
                </span>
              ) : (
                'Upload'
              )}
            </button>
            {message && <span role="alert">{message}</span>}
          </form>
        )}
    </section>
  )
}

export function Progress({ row }: { row: Row }) {
  const [stage, setStage] = useState('In progress')
  return (
    <details>
      <summary>Record site progress</summary>
      <p>
        Update physical completion independently of billing. Each entry is
        retained in the project history.
      </p>
      <Form
        op="progress"
        id={row.id}
        revision={row.revision}
        label="Post update"
      >
        <label>
          Work stage
          <select
            name="stage"
            value={stage}
            onChange={(e) => setStage(e.target.value)}
          >
            {['Planned', 'In progress', 'On hold', 'Completed'].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Physical completion (%)
          <input
            key={stage}
            name="progress"
            type="number"
            required
            min={0}
            max={100}
            readOnly={stage === 'Completed' || stage === 'Planned'}
            defaultValue={
              stage === 'Completed'
                ? 100
                : stage === 'Planned'
                  ? 0
                  : row.progress
            }
          />
        </label>
        {stage === 'Completed' && (
          <label>
            Completion date
            <input
              name="completion"
              type="date"
              min={row.day}
              max={today()}
              required
            />
          </label>
        )}
        <label>
          Site update
          <input
            name="note"
            required
            maxLength={2000}
            placeholder="Work done or reason for delay"
          />
        </label>
      </Form>
    </details>
  )
}
