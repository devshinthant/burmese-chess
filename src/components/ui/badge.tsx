import type { HTMLAttributes } from 'react'

const VARIANT = {
  default: 'border-transparent bg-primary text-primary-foreground',
  secondary: 'border-transparent bg-muted text-foreground',
  outline: 'border-border text-foreground',
} as const

export function Badge({ variant = 'secondary', className = '', ...props }: HTMLAttributes<HTMLSpanElement> & { variant?: keyof typeof VARIANT }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium ${VARIANT[variant]} ${className}`} {...props} />
}
