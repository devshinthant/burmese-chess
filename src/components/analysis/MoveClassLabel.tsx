import { term, type TermId } from '../../i18n'
import { useLang } from '../../i18n/I18nProvider'
import { Rendered } from '../../i18n/T'
import type { MoveClass } from '../../lib/analysis/classify'

export const MOVE_CLASS_COLOR: Record<MoveClass, string> = {
  best: 'var(--color-jade)',
  good: '#5f8f7f',
  inaccuracy: 'var(--color-gold)',
  mistake: '#c2621d',
  blunder: 'var(--color-lacquer)',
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

/** A coloured pill with the label in words, for beginners. */
export function MoveClassLabel({ cls }: { cls: MoveClass }) {
  const { lang } = useLang()
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-sm font-bold text-paper"
      style={{ background: MOVE_CLASS_COLOR[cls] }}
    >
      <span aria-hidden="true">{MOVE_CLASS_SYMBOL[cls]}</span>
      <Rendered t={term(MOVE_CLASS_TERM[cls], lang)} />
    </span>
  )
}
