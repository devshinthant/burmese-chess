/** shadcn-style button classes, usable on <button> and on router <Link>s. */
const BASE =
  'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-50'

const VARIANT = {
  default: 'bg-primary text-primary-foreground shadow-xs hover:bg-primary-hover',
  outline: 'border border-border bg-background shadow-xs hover:bg-muted',
  secondary: 'bg-muted text-foreground hover:bg-muted/70',
  ghost: 'hover:bg-muted',
  destructive: 'bg-destructive text-white shadow-xs hover:opacity-90',
} as const

const SIZE = {
  default: 'h-10 px-4',
  sm: 'h-9 px-3',
  lg: 'h-11 px-6',
  icon: 'size-10',
} as const

export function button({ variant = 'default', size = 'default' }: { variant?: keyof typeof VARIANT; size?: keyof typeof SIZE } = {}): string {
  return `${BASE} ${VARIANT[variant]} ${SIZE[size]}`
}
