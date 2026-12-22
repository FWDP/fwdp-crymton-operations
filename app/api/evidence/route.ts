import { session, configured, origin } from '@/lib/live/server'
const fail = (status: number) => new Response(null, { status })
export async function POST(req: Request) {
  if (!configured || req.headers.get('origin') !== origin) return fail(403)
  const length = Number(req.headers.get('content-length'))
  if (!length || length > 5300000) return fail(413)
  const { profile, db } = await session()
  if (!profile) return fail(403)
  const form = await req.formData().catch(() => null)
  if (!form) return fail(400)
  const file = form.get('file'),
    id = String(form.get('id'))
  if (
    !(file instanceof File) ||
    file.size > 5242880 ||
    !/^[0-9a-f-]{36}$/.test(id)
  )
    return fail(400)
  const head = Buffer.from(await file.slice(0, 8).arrayBuffer()).toString('hex')
  const ext = head.startsWith('255044462d')
    ? 'pdf'
    : head.startsWith('ffd8ff')
      ? 'jpg'
      : head === '89504e470d0a1a0a'
        ? 'png'
        : null
  if (
    !ext ||
    file.type !==
      { pdf: 'application/pdf', jpg: 'image/jpeg', png: 'image/png' }[ext]
  )
    return fail(415)
  const { data: document } = await db
    .from('records')
    .select('id')
    .eq('id', id)
    .eq('owner_id', profile.id)
    .eq('archived', false)
    .in('kind', ['budgets', 'expenses'])
    .in('status', ['Draft', 'Returned', 'Posted'])
    .maybeSingle()
  if (!document) return fail(403)
  const { error } = await db.storage
    .from('evidence')
    .upload(id + '/' + crypto.randomUUID() + '.' + ext, file)
  return fail(error ? 403 : 201)
}
export async function GET(req: Request) {
  if (!configured) return fail(503)
  const { profile, db } = await session()
  const path = new URL(req.url).searchParams.get('path') || ''
  if (
    !profile ||
    !/^([0-9a-f-]{36})\/([0-9a-f-]{36})\.(pdf|png|jpg)$/.test(path)
  )
    return fail(403)
  const { data: document } = await db
    .from('records')
    .select('id')
    .eq('id', path.split('/')[0])
    .eq('archived', false)
    .in('kind', ['budgets', 'expenses'])
    .maybeSingle()
  if (!document) return fail(404)
  const { data } = await db.storage.from('evidence').download(path)
  if (!data) return fail(404)
  return new Response(data, {
    headers: {
      'Content-Disposition':
        'attachment; filename="' + path.split('/')[1] + '"',
      'Cache-Control': 'private,no-store',
      'Content-Type': 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
