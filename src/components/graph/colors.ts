import type { Category } from '../../lib/concepts'

export const CATEGORY_COLOR: Record<Category, string> = {
  rules: 'var(--color-chart-4)',
  tactics: 'var(--color-chart-2)',
  strategy: 'var(--color-chart-1)',
  phases: 'var(--color-chart-3)',
}

export const MARK_COLOR = { learned: 'var(--color-primary)', weak: 'var(--color-destructive)' } as const
