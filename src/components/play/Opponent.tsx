import type { MessageKey } from '../../i18n'
import type { Level } from '../../lib/play/levels'
import { GLYPH, TEXT_STYLE } from '../ChessGlyph'

/** Difficulty bands for the eight levels: a name and a colour from green (easy) to red (expert). */
export const TIERS = [
  { key: 'play.tier.easy', color: '#059669', levels: [1, 2] },
  { key: 'play.tier.medium', color: '#0284c7', levels: [3, 4] },
  { key: 'play.tier.hard', color: '#d97706', levels: [5, 6] },
  { key: 'play.tier.expert', color: '#dc2626', levels: [7, 8] },
] as const satisfies readonly { key: MessageKey; color: string; levels: readonly Level[] }[]

export function tierOf(level: Level) {
  return TIERS.find((t) => (t.levels as readonly Level[]).includes(level))!
}

/** Each level's avatar: a stronger piece as the computer gets stronger. */
const AVATAR: Record<Level, keyof typeof GLYPH> = { 1: 'pawn', 2: 'pawn', 3: 'knight', 4: 'knight', 5: 'bishop', 6: 'rook', 7: 'queen', 8: 'king' }

/** Round avatar for a computer level, tinted in its difficulty colour. */
export function OpponentAvatar({ level, size = 40 }: { level: Level; size?: number }) {
  const { color } = tierOf(level)
  return (
    <span
      className="grid shrink-0 place-items-center rounded-full border-2 font-chess leading-none"
      style={{ width: size, height: size, fontSize: size * 0.6, color, borderColor: color, background: `color-mix(in srgb, ${color} 14%, transparent)` }}
      aria-hidden="true"
    >
      {GLYPH[AVATAR[level]] + TEXT_STYLE}
    </span>
  )
}

/** Eight bars, filled up to the level, in the difficulty colour. */
export function StrengthBars({ level, max = 8 }: { level: Level; max?: number }) {
  const { color } = tierOf(level)
  return (
    <span className="flex items-end gap-0.5" aria-hidden="true">
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className="w-1.5 rounded-sm bg-muted" style={{ height: 6 + i * 2, background: i < level ? color : undefined }} />
      ))}
    </span>
  )
}
