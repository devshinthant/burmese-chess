import { GLYPH, TEXT_STYLE } from './ChessGlyph'

export function Logo({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={className}>
      <circle cx="24" cy="24" r="23" fill="var(--color-lacquer)" />
      <circle cx="24" cy="24" r="19.5" fill="none" stroke="var(--color-gold)" strokeWidth="1.5" />
      <text
        x="24"
        y="33"
        textAnchor="middle"
        fontSize="26"
        fontFamily="var(--font-chess)"
        fill="var(--color-paper)"
      >
        {GLYPH.knight + TEXT_STYLE}
      </text>
    </svg>
  )
}
