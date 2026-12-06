import type { HTMLAttributes } from 'react'

export const CARD = 'rounded-xl border border-border bg-background shadow-xs'

/** shadcn-style card: white, 1px border, faint shadow. */
export function Card({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`${CARD} ${className}`} {...props} />
}
