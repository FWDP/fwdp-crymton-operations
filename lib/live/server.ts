import 'server-only'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'

export const url = process.env.NEXT_PUBLIC_SUPABASE_URL
export const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
export const origin = process.env.APP_URL
export const configured = !!(
  url &&
  key &&
  origin &&
  (/^https:\/\//.test(origin) ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))
)
export async function client(writable = false) {
  if (!configured) throw Error('Missing workspace configuration')
  const jar = await cookies()
  return createServerClient(url!, key!, {
    cookieOptions: {
      httpOnly: true,
      sameSite: 'lax',
      secure: origin!.startsWith('https:'),
    },
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (values) => {
        if (writable)
          for (const { name, value, options } of values)
            jar.set(name, value, options)
      },
    },
  })
}
export async function session(writable = false) {
  const db = await client(writable)
  const {
    data: { user },
  } = await db.auth.getUser()
  const profile = user
    ? (
        await db
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .eq('active', true)
          .maybeSingle()
      ).data
    : null
  return { db, profile, user }
}
