import { term, type TermId } from '../../i18n'
import { useLang } from '../../i18n/I18nProvider'
import { Rendered } from '../../i18n/T'
import type { MoveClass } from '../../lib/analysis/classify'

export const MOVE_CLASS_COLOR: Record<MoveClass, string> = {
  best: '#059669',
  good: '#64748b',
  inaccuracy: '#d97706',
  mistake: '#ea580c',
  blunder: '#dc2626',
}

export const MOVE_CLASS_TERM: Record<MoveClass, TermId> = {
  best: 'best-move',
  good: 'good-move',
  inaccuracy: 'inaccuracy',
  mistake: 'mistake',
  blunder: 'blunder',
}

export const MOVE_CLASS_SYMBOL: Record<MoveClass, string> = { best: '★', good: '✓', inaccuracy: '?!', mistake: '?', blunder: '??' }

export function MoveClassDot({ cls }: { cls: MoveClass }) {
  return <span className="inline-block size-2.5 shrink-0 rounded-full" style={{ background: MOVE_CLASS_COLOR[cls] }} aria-hidden="true" />
}

/** Solid round marker with the symbol, then the label in words (for beginners) in the class colour. */
export function MoveClassLabel({ cls }: { cls: MoveClass }) {
  const { lang } = useLang()
  const color = MOVE_CLASS_COLOR[cls]
  return (
    <span className="inline-flex items-center gap-2 text-base font-semibold" style={{ color }}>
      <span className="grid size-6 place-items-center rounded-full text-xs font-bold text-white" style={{ background: color }} aria-hidden="true">
        {MOVE_CLASS_SYMBOL[cls]}
      </span>
      <Rendered t={term(MOVE_CLASS_TERM[cls], lang)} />
    </span>
  )
}
