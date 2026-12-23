'use server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createClient } from '@supabase/supabase-js'
import { z } from 'zod'
import { client, session, url, origin, configured } from './server'
export async function auth(form: FormData) {
  if (!configured) redirect('/')
  const db = await client(true)
  const email = String(form.get('email')).trim(),
    password = String(form.get('password') || '')
  const op = form.get('op')
  if (op === 'logout') {
    const { error } = await db.auth.signOut({ scope: 'local' })
    if (error) throw Error('Sign out failed. Please retry.')
    redirect('/')
  }
  if (op === 'reset') {
    const { error } = await db.auth.resetPasswordForEmail(email, {
      redirectTo: origin + '/confirm',
    })
    redirect(error ? '/?notice=recovery' : '/?notice=sent')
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
    if (!(await session(true)).profile) redirect('/')
    if (password.length < 12 || (await db.auth.updateUser({ password })).error)
      redirect('/password?notice=invalid')
    redirect('/')
  }
  if (op !== 'login' || !password || !z.email().safeParse(email).success)
    redirect('/?notice=invalid')
  if ((await db.auth.signInWithPassword({ email, password })).error)
    redirect('/?notice=invalid')
  redirect('/')
}
export async function mutate(form: FormData) {
  if (!configured) return 'Workspace unavailable.'
  const { db, profile } = await session(true)
  if (!profile) return 'Access unavailable. Sign in again.'
  const val = (k: string) => String(form.get(k) ?? '').trim()
  const op = val('op'),
    id = val('id')
  if (op === 'invite') {
    if (profile.role !== 'Administrator')
      return 'Only an administrator can invite employees.'
    if (!process.env.SUPABASE_SECRET_KEY)
      return 'Invitations require a server administration key. Contact the deployment owner.'
    if (
      !z.email().safeParse(val('email')).success ||
      !val('name') ||
      val('name').length > 120
    )
      return 'Enter a valid email and a name of up to 120 characters.'
    const role = await db
      .from('roles')
      .select('name')
      .eq('name', val('role'))
      .maybeSingle()
    if (!role.data)
      return 'Choose an existing role before inviting this employee.'
  }
  if (
    op === 'profile' &&
    id === profile.id &&
    (val('role') !== profile.role || !form.has('active'))
  )
    return 'A second administrator must change your access.'
  const fields = Object.fromEntries(
    [...form]
      .filter(([k]) => !k.startsWith('$') && k !== 'op')
      .map(([k, v]) => [k, String(v).trim() || null]),
  )
  async function execute() {
    if (op === 'progress') {
      const { data: role } = await db
        .from('roles')
        .select('rights')
        .eq('name', profile.role)
        .maybeSingle()
      if (
        profile.role !== 'Administrator' &&
        !role?.rights.includes('edit_project')
      )
        return { error: true }
      return db.rpc('record_progress', {
        project_id: id,
        expected_revision: Number(val('revision')),
        percent_done: Number(val('progress')),
        next_stage: val('stage'),
        update_note: val('note'),
        completion: val('completion') || null,
      })
    }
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
          const saved = await db
            .from('profiles')
            .insert({ name, role, id: data.user.id })
          if (saved.error) return { error: true, partial: true }
          return saved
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
          return db.from('categories').upsert({
            ...(id ? { id } : {}),
            name,
            service: form.has('service'),
            active,
          })
      }
    }
    const lines = form.getAll('description').map((description, i) => ({
      description,
      unit: form.getAll('unit')[i],
      price: form.getAll('price')[i],
      quantity: form.getAll('quantity')[i],
    }))
    return db.rpc('transact', { action: op, data: { ...fields, lines } })
  }
  const result = await execute()
  if ('partial' in result)
    return 'Auth accepted the invitation but the profile could not be created. Access is blocked. Verify the identity and repair the profile before retrying.'
  if (result.error && typeof result.error === 'object') {
    if (result.error.code === 'P1001')
      return 'Could not save. Expenses and returns exceed the released balance. Check the remaining funds.'
    if (result.error.code === 'P1002')
      return 'Could not save. The order exceeds the approved request. Correct the amount or obtain a new approval.'
  }
  if (result.error && op === 'invite')
    return 'Invitation failed. Check existing accounts, SMTP configuration and invitation limits.'
  if (result.error && op === 'progress')
    return 'Check project access and progress. Completion requires 100% and an actual date. Refresh if another user changed the project.'
  if (result.error)
    return 'Could not save. Check permissions, required fields, dates, remaining balances and duplicate references. Refresh before retrying.'
  revalidatePath('/', 'layout')
  return ''
}
