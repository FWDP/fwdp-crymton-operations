'use client'
import { useFormStatus } from 'react-dom'

export function Pending() {
  const { pending } = useFormStatus()
  return pending ? <p role="status">Please wait…</p> : null
}
