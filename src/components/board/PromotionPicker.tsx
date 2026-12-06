import type { Color, PieceSymbol } from 'chess.js'
import { term } from '../../i18n'
import { useLang } from '../../i18n/I18nProvider'
import { T } from '../../i18n/T'
import { PIECE_TERM } from '../../lib/chess/pieces'

const GLYPHS: Record<Color, Record<'q' | 'r' | 'b' | 'n', string>> = {
  w: { q: '♕', r: '♖', b: '♗', n: '♘' },
  b: { q: '♛', r: '♜', b: '♝', n: '♞' },
}

export function PromotionPicker({ color, onChoose, onCancel }: { color: Color; onChoose: (p: PieceSymbol) => void; onCancel: () => void }) {
  const { lang } = useLang()
  return (
    <div role="dialog" aria-modal="true" className="absolute inset-0 z-10 grid place-items-center rounded-lg bg-black/40" onClick={onCancel}>
      <div className="rounded-xl border border-border bg-background p-4 shadow-lg" onClick={(e) => e.stopPropagation()}>
        <p className="mb-3 text-center text-sm font-semibold text-foreground">
          <T k="play.promote" />
        </p>
        <div className="flex gap-2">
          {(['q', 'r', 'b', 'n'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onChoose(p)}
              aria-label={term(PIECE_TERM[p], lang).text}
              className="grid size-16 place-items-center rounded-lg border border-border bg-background text-5xl hover:bg-muted"
              style={{ fontFamily: 'var(--font-chess)' }}
            >
              {GLYPHS[color][p]}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
