import { GLYPH, TEXT_STYLE } from './ChessGlyph'

export function Logo({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <rect width="32" height="32" rx="8" fill="var(--color-primary)" />
      <text x="16" y="23.5" textAnchor="middle" fontSize="20" fontFamily="var(--font-chess)" fill="var(--color-primary-foreground)">
        {GLYPH.knight + TEXT_STYLE}
      </text>
    </svg>
  )
}
