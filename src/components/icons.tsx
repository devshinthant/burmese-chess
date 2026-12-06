import { GLYPH, TEXT_STYLE } from './ChessGlyph'

const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const

export function AnalyseIcon({ className = '' }: { className?: string }) {
  return (
    <svg {...base} className={className}>
      <path d="M4 4h8v8H4zM8 4v8M4 8h8" />
      <circle cx="16" cy="16" r="4" />
      <path d="m19 19 2.5 2.5" />
    </svg>
  )
}

export function PlayIcon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <text x="12" y="19.5" textAnchor="middle" fontSize="21" fontFamily="var(--font-chess)" fill="currentColor">
        {GLYPH.knight + TEXT_STYLE}
      </text>
    </svg>
  )
}

export function LessonsIcon({ className = '' }: { className?: string }) {
  return (
    <svg {...base} className={className}>
      <path d="M12 6c-2-1.5-5-2-8-1.5v14c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-14c-3-.5-6 0-8 1.5zM12 6v14" />
    </svg>
  )
}
