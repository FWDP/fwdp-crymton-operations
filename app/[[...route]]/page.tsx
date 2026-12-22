import { Pending } from '@/components/live/pending'
import Link from 'next/link'
import Demo from '@/components/demo-page'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import { configured, session } from '@/lib/live/server'
import { auth } from '@/lib/live/actions'
import { modules, type Workspace } from '@/lib/live/model'
import { Live } from '@/components/live/workspace'
export const dynamic = 'force-dynamic'
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ route?: string[] }>
  searchParams: Promise<{ notice?: string }>
}) {
  if (process.env.CRYMTON_LOCAL_DEMO === '1' && !process.env.VERCEL)
    return <Demo params={params} />
  const { route = [] } = await params
  const [page = 'dashboard', id] = route
  if (
    route.length > 2 ||
    ![
      'dashboard',
      'reports',
      'settings',
      'users',
      'help',
      'accounting',
      'password',
      'notifications',
      ...modules(() => true),
    ].includes(page)
  )
    notFound()
  const notice = (await searchParams).notice
  const { db, profile, user } = configured ? await session() : {}
  if (!profile || !db || page === 'password')
    return (
      <main className="live login">
        <form action={auth}>
          <Image
            src="/crymton.png"
            loading="eager"
            alt="CRYMTON Comtech Sales and Services"
            width={236}
            height={69}
            unoptimized
          />
          <h1>Operations workspace</h1>
          {notice && (
            <p role="status">
              {notice === 'sent'
                ? 'If this account is eligible, check your email for a recovery code.'
                : notice === 'recovery'
                  ? 'Recovery is unavailable. Please try again later.'
                  : 'Unable to authenticate. Check your details or request a new code.'}
            </p>
          )}
          {!configured ? (
            <p role="alert">
              Workspace unavailable. Contact your administrator to configure
              Supabase and the application URL.
            </p>
          ) : user && !profile ? (
            <>
              <p>No active workspace access.</p>
              <button name="op" value="logout">
                Sign out
              </button>
            </>
          ) : user ? (
            <>
              <label>
                New password
                <input
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  required
                  name="password"
                />
              </label>
              <button name="op" value="password">
                Save password
              </button>
            </>
          ) : (
            <>
              <p>Use your invited personal or corporate email.</p>
              <label>
                Email
                <input
                  required
                  name="email"
                  type="email"
                  autoComplete="email"
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  name="password"
                  autoComplete="current-password"
                />
              </label>
              <button name="op" value="login">
                Sign in
              </button>
              <button name="op" value="reset">
                Send reset code
              </button>
              <Link href="/confirm">Enter invitation or reset code</Link>
            </>
          )}
          <Pending />
          <small>Powered by FWDP</small>
        </form>
      </main>
    )
  const admin = profile.role === 'Administrator'
  const tables = [
    'roles',
    'records',
    'contracts',
    'categories',
    'items',
    'history',
    'notifications',
    'organization',
    'profiles',
    'project_access',
    'project_updates',
    'audit',
  ]
  const results = await Promise.all(
    tables.map(async (t) => {
      if (!admin && (t === 'audit' || t === 'project_access')) return []
      const rows = []
      for (let start = 0; ; start += 500) {
        const order =
          t === 'organization'
            ? 'singleton'
            : t === 'roles'
              ? 'name'
              : ['contracts', 'project_access'].includes(t)
                ? 'project'
                : 'id'
        let q = db
          .from(t)
          .select(t === 'audit' ? 'actor,occurred,entity' : '*')
          .order(order, {
            ascending: !['audit', 'notifications', 'history'].includes(t),
          })
        if (t === 'project_access') q = q.order('person')
        const { data, error } = await q.range(start, start + 499)
        if (error || !data)
          throw Error('Workspace read failed. Check schema and permissions.')
        rows.push(...data)
        if (data.length < 500 || t === 'audit') return rows
      }
    }),
  )
  const [
    roles,
    records,
    contracts,
    categories,
    items,
    history,
    messages,
    org,
    profiles,
    access,
    updates,
    audit,
  ] = results as unknown as [
    Workspace['roles'],
    Workspace['records'],
    { project: string; amount: number }[],
    Workspace['categories'],
    Workspace['items'],
    Workspace['history'],
    Workspace['messages'],
    Workspace['org'][],
    Workspace['profiles'],
    Workspace['access'],
    Workspace['updates'],
    Workspace['audit'],
  ]
  const permissions = roles.find((r) => r.name === profile.role)?.rights || []
  const can = (s: string) => admin || permissions.includes(s)
  if (
    ![
      'dashboard',
      'reports',
      'notifications',
      'help',
      ...(admin ? ['users', 'settings'] : []),
      ...(can('finance') ? ['accounting'] : []),
      ...modules(can),
    ].includes(page)
  )
    notFound()
  if (id && !records.some((r) => r.id === id && r.kind === page)) notFound()
  for (const c of contracts) {
    const r = records.find((r) => r.id === c.project)
    if (r) r.amount = c.amount
  }
  const files =
    id && ['budgets', 'expenses'].includes(page)
      ? (await db.storage.from('evidence').list(id)).data?.map((f) => f.name) ||
        []
      : []
  return (
    <Live
      key={page + id}
      page={page}
      id={id}
      data={{
        updates: updates.sort((a, b) => b.revision - a.revision),
        files,
        me: profile,
        permissions,
        roles,
        records,
        categories,
        items,
        history,
        messages,
        org: org[0],
        profiles,
        access,
        audit,
      }}
    />
  )
}
