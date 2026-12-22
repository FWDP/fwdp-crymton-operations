import { createClient } from '@supabase/supabase-js'
import { configured, origin, url } from '@/lib/live/server'
type Message = {
  attempt: number
  message: number
  email: string
  kind: string
  document_id: string
}
async function deliver(m: Message) {
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) return 'failed'
  const link = origin + '/' + m.kind + '/' + m.document_id
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    signal: AbortSignal.timeout(5000),
    headers: {
      Authorization: 'Bearer ' + process.env.RESEND_API_KEY,
      'Content-Type': 'application/json',
      'Idempotency-Key': 'crymton-' + m.message,
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to: [m.email],
      subject: 'CRYMTON operations update',
      html:
        '<img width="180" alt="CRYMTON" src="' +
        origin +
        '/crymton.png"><p>An operations record needs your attention.</p><a href="' +
        link +
        '">Sign in to view</a>',
    }),
  })
  return response.ok ? 'sent' : 'failed'
}
export async function GET(req: Request) {
  if (
    !process.env.CRON_SECRET ||
    req.headers.get('authorization') !== 'Bearer ' + process.env.CRON_SECRET
  )
    return new Response(null, { status: 401 })
  if (!configured || !process.env.SUPABASE_SECRET_KEY)
    return new Response(null, { status: 503 })
  const worker = createClient(url!, process.env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false },
  })
  if ((await worker.rpc('reminders')).error)
    return new Response(null, { status: 503 })
  if (
    process.env.EMAIL_MODE !== 'live' ||
    !process.env.RESEND_API_KEY ||
    !process.env.EMAIL_FROM
  )
    return Response.json(
      { email: 'disabled', reminders: 'processed' },
      { status: 503 },
    )
  let failed = 0
  for (let i = 0; i < 10; i++) {
    const { data, error } = await worker.rpc('next_delivery')
    if (error) return new Response(null, { status: 503 })
    if (!data.length) break
    const result = await deliver(data[0]).catch(() => 'failed')
    if (result === 'failed') failed++
    if (
      (
        await worker
          .from('delivery_attempts')
          .update({ result })
          .eq('id', data[0].attempt)
      ).error
    )
      return new Response(null, { status: 503 })
  }
  if (failed) return Response.json({ failed }, { status: 502 })
  return new Response(null, { status: 204 })
}
