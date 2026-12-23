'use client'
import { useFormStatus } from 'react-dom'
import type { ReactNode } from 'react'
export function AuthButton({
  value,
  children,
}: {
  value: string
  children: ReactNode
}) {
  const { pending } = useFormStatus()
  return (
    <button disabled={pending} name="op" value={value}>
      {children}
    </button>
  )
}
export function Pending() {
  const { pending } = useFormStatus()
  return (
    <span role="status">
      {pending && <span className="processing">Processing request…</span>}
    </span>
  )
}
