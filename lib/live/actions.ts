'use server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createClient } from '@supabase/supabase-js'
import { client, session, url, origin } from './server'
export async function auth(form: FormData) {
  const db = await client(true)
  const email = String(form.get('email')).trim(),
    password = String(form.get('password') || '')
  const op = form.get('op')
  if (op === 'logout') {
    await db.auth.signOut({ scope: 'local' })
    redirect('/')
  }
  if (op === 'reset') {
    await db.auth.resetPasswordForEmail(email, {
      redirectTo: origin + '/confirm',
    })
    redirect('/?notice=sent')
  }
  if (op === 'confirm') {
    const type = form.get('type')
    if (type !== 'invite' && type !== 'recovery') redirect('/?notice=invalid')
    const { error } = await db.auth.verifyOtp({
      type,
      email,
      token: String(form.get('token')),
    })
    if (error) redirect('/?notice=invalid')
    redirect('/password')
  }
  if (op === 'password') {
    if (password.length < 12 || (await db.auth.updateUser({ password })).error)
      redirect('/password?notice=invalid')
    redirect('/')
  }
  if ((await db.auth.signInWithPassword({ email, password })).error)
    redirect('/?notice=invalid')
  redirect('/')
}
export async function mutate(form: FormData) {
  const { db, profile } = await session(true)
  if (!profile) return 'Access unavailable. Sign in again.'
  const val = (k: string) => String(form.get(k) ?? '').trim()
  const op = val('op'),
    id = val('id')
  const fields = Object.fromEntries(
    [...form]
      .filter(([k]) => !k.startsWith('$') && k !== 'op')
      .map(([k, v]) => [k, String(v).trim() || null]),
  )
  async function execute() {
    if (op === 'read') {
      const q = db
        .from('notifications')
        .update({ seen: true })
        .eq('recipient', profile.id)
      return id ? q.eq('id', id) : q
    }
    if (op === 'preference')
      return db.rpc('email_preference', { enabled: form.has('enabled') })
    if (
      [
        'invite',
        'profile',
        'role',
        'grant',
        'revoke',
        'category',
        'organization',
      ].includes(op)
    ) {
      if (profile.role !== 'Administrator') return { error: true }
      const name = val('name'),
        role = val('role'),
        active = form.has('active')
      switch (op) {
        case 'invite': {
          if (!process.env.SUPABASE_SECRET_KEY || !name) return { error: true }
          const admin = createClient(url!, process.env.SUPABASE_SECRET_KEY, {
            auth: { persistSession: false, autoRefreshToken: false },
          })
          const { data, error } = await admin.auth.admin.inviteUserByEmail(
            val('email'),
            { redirectTo: origin + '/confirm' },
          )
          if (error || !data.user) return { error: true }
          return db.from('profiles').insert({ name, role, id: data.user.id })
        }
        case 'profile':
          return db.from('profiles').update({ name, role, active }).eq('id', id)
        case 'role':
          return db
            .from('roles')
            .update({ rights: form.getAll('rights') })
            .eq('name', name)
        case 'grant':
          return db
            .from('project_access')
            .insert({ project: val('project'), person: id })
        case 'revoke':
          return db
            .from('project_access')
            .delete()
            .eq('project', val('project'))
            .eq('person', id)
        case 'organization':
          return db
            .from('organization')
            .update({
              name,
              address: val('address'),
              phone: val('phone'),
              email: val('email'),
            })
            .eq('singleton', true)
        case 'category':
          return db
            .from('categories')
            .upsert({
              ...(id ? { id } : {}),
              name,
              service: form.has('service'),
              active,
            })
      }
    }
    const lines = form
      .getAll('description')
      .map((description, i) => ({
        description,
        unit: form.getAll('unit')[i],
        price: form.getAll('price')[i],
        quantity: form.getAll('quantity')[i],
      }))
    return db.rpc('transact', { action: op, data: { ...fields, lines } })
  }
  const result = await execute()
  if (result.error)
    return 'Could not save. Check permissions, required fields, dates, remaining balances and duplicate references. Refresh before retrying.'
  revalidatePath('/', 'layout')
  return ''
}
