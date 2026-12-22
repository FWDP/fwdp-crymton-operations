import 'server-only'
import { applicationOrigin } from './origin'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'

export const url = process.env.NEXT_PUBLIC_SUPABASE_URL
export const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
export const origin = applicationOrigin(process.env.APP_URL)
export const configured = !!(url && key && origin)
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
  // Never treat an unverified or mismatched identity as a workspace member.
  const active =
    user &&
    !user.is_anonymous &&
    profile?.id === user.id &&
    profile.active === true
  return { db, profile: active ? profile : null, user }
}
