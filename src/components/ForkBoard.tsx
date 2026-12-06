import { GLYPH, TEXT_STYLE } from './ChessGlyph'

const SQ = 40
const FILES = 'abcdefgh'

// file a–h, rank 1–8 → top-left corner of the square, white at the bottom.
const at = (square: string) => ({ x: FILES.indexOf(square[0]!) * SQ, y: (8 - Number(square[1])) * SQ })

type Piece = { square: string; glyph: string; white: boolean }

// A knight fork: the white knight on c7 attacks the black king on e8 and the rook on a8.
const PIECES: Piece[] = [
  { square: 'a8', glyph: GLYPH.rook, white: false },
  { square: 'e8', glyph: GLYPH.king, white: false },
  { square: 'f7', glyph: GLYPH.pawn, white: false },
  { square: 'g7', glyph: GLYPH.pawn, white: false },
  { square: 'h7', glyph: GLYPH.pawn, white: false },
  { square: 'c7', glyph: GLYPH.knight, white: true },
  { square: 'f2', glyph: GLYPH.pawn, white: true },
  { square: 'g2', glyph: GLYPH.pawn, white: true },
  { square: 'h2', glyph: GLYPH.pawn, white: true },
  { square: 'g1', glyph: GLYPH.king, white: true },
]

const centre = (square: string) => {
  const { x, y } = at(square)
  return { x: x + SQ / 2, y: y + SQ / 2 }
}

function Arrow({ from, to }: { from: string; to: string }) {
  const a = centre(from)
  const b = centre(to)
  // Stop short of the target so the arrowhead sits at the edge of the piece.
  const len = Math.hypot(b.x - a.x, b.y - a.y)
  const k = (len - 15) / len
  return (
    <line
      x1={a.x}
      y1={a.y}
      x2={a.x + (b.x - a.x) * k}
      y2={a.y + (b.y - a.y) * k}
      stroke="var(--color-gold)"
      strokeWidth="5"
      strokeLinecap="round"
      markerEnd="url(#fork-head)"
      opacity="0.95"
    />
  )
}

/** Decorative board illustrating "a reason for every move". */
export function ForkBoard({ className = '' }: { className?: string }) {
  return (
    <svg viewBox={`-8 -8 ${8 * SQ + 16} ${8 * SQ + 16}`} aria-hidden="true" className={className}>
      <defs>
        <marker id="fork-head" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3" markerHeight="3" orient="auto">
          <path d="M0 0 L10 5 L0 10 z" fill="var(--color-gold)" />
        </marker>
      </defs>
      <rect x="-8" y="-8" width={8 * SQ + 16} height={8 * SQ + 16} rx="14" fill="var(--color-lacquer-deep)" />
      <rect x="-3" y="-3" width={8 * SQ + 6} height={8 * SQ + 6} rx="4" fill="none" stroke="var(--color-gold)" strokeWidth="1.5" />
      {Array.from({ length: 64 }, (_, i) => {
        const f = i % 8
        const r = Math.floor(i / 8)
        return (
          <rect
            key={i}
            x={f * SQ}
            y={r * SQ}
            width={SQ}
            height={SQ}
            fill={(f + r) % 2 === 0 ? 'var(--color-square-light)' : 'var(--color-square-dark)'}
          />
        )
      })}
      <rect {...at('c7')} width={SQ} height={SQ} fill="var(--color-gold)" opacity="0.55" />
      {['e8', 'a8'].map((s) => (
        <circle key={s} cx={centre(s).x} cy={centre(s).y} r={SQ / 2 - 3} fill="none" stroke="var(--color-lacquer)" strokeWidth="3" />
      ))}
      <Arrow from="c7" to="e8" />
      <Arrow from="c7" to="a8" />
      {PIECES.map((p) => {
        const c = centre(p.square)
        return (
          <text
            key={p.square}
            x={c.x}
            y={c.y + 11}
            textAnchor="middle"
            fontSize="32"
            fontFamily="var(--font-chess)"
            fill={p.white ? 'var(--color-paper)' : 'var(--color-ink)'}
            stroke={p.white ? 'var(--color-ink)' : 'none'}
            strokeWidth="1.8"
            paintOrder="stroke"
          >
            {p.glyph + TEXT_STYLE}
          </text>
        )
      })}
    </svg>
  )
}
