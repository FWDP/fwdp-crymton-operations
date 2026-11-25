import { Slot } from '@radix-ui/react-slot'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { ComponentProps } from 'react'

export function Button({ asChild, variant = 'default', className, ...props }: ComponentProps<'button'> & { asChild?: boolean; variant?: 'default' | 'outline' | 'ghost' }) {
  const Component = asChild ? Slot : 'button'
  return <Component className={twMerge(clsx('button', 'button-' + variant, className))} {...props} />
}
