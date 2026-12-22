import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { configured, url, key, origin } from '@/lib/live/server'
export async function proxy(request: NextRequest) {
  if (!configured) return NextResponse.next()
  let response = NextResponse.next({ request })
  const db = createServerClient(url!, key!, {
    cookieOptions: {
      httpOnly: true,
      sameSite: 'lax',
      secure: origin!.startsWith('https:'),
    },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(values) {
        for (const { name, value } of values) request.cookies.set(name, value)
        response = NextResponse.next({ request })
        for (const { name, value, options } of values)
          response.cookies.set(name, value, options)
      },
    },
  })
  await db.auth.getClaims()
  response.headers.set('Cache-Control', 'private, no-store')
  return response
}
export const config = { matcher: ['/((?!_next/|api/|icon.png|crymton.png).*)'] }
