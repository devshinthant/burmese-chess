import { Chess, validateFen } from 'chess.js'
import { LEVELS } from '../concepts/types'
import type { Lesson } from '../lessons/types'
import { playerColor, playUci, replaySolution } from '../lessons/script'

const SUCCESS_TYPES = ['checkmate', 'give-check', 'piece-on-square', 'material-gain', 'survive-n-moves']

const isText = (v: unknown): boolean =>
  typeof v === 'object' && v !== null && typeof (v as { en: unknown }).en === 'string' && !!(v as { en: string }).en && typeof (v as { my: unknown }).my === 'string'

/**
 * Checks lesson files: shape, links to concepts and other lessons, a legal start position whose side
 * to move is the learner, and that every scripted lesson can be won by replaying its solution.
 */
export function validateLessons(lessons: Lesson[], concepts: { id: string; relatedLessons: string[] }[]): string[] {
  const errors: string[] = []
  const ids = new Set<string>()
  const conceptById = new Map(concepts.map((c) => [c.id, c]))

  for (const l of lessons) {
    const where = `lesson "${l.id}"`
    if (ids.has(l.id)) errors.push(`${where}: duplicate id`)
    ids.add(l.id)

    const concept = conceptById.get(l.conceptId)
    if (!concept) errors.push(`${where}: unknown concept "${l.conceptId}"`)
    else if (!concept.relatedLessons.includes(l.id)) errors.push(`${where}: concept "${l.conceptId}" should list it in relatedLessons`)
    if (!LEVELS.includes(l.level)) errors.push(`${where}: level must be one of ${LEVELS.join(', ')}`)
    for (const [field, text] of [['title', l.title], ['instructions', l.instructions], ['onGoodMove', l.feedback?.onGoodMove], ['onWrongMove', l.feedback?.onWrongMove], ...l.hints.map((h, i) => [`hint ${i + 1}`, h])] as const) {
      if (!isText(text)) errors.push(`${where}: ${field} needs { en, my } with English text`)
    }
    if (!SUCCESS_TYPES.includes(l.success?.type)) errors.push(`${where}: success.type must be one of ${SUCCESS_TYPES.join(', ')}`)
    if (l.solution.length === 0) errors.push(`${where}: solution is empty`)

    const fen = validateFen(l.startFen)
    if (!fen.ok) {
      errors.push(`${where}: invalid startFen (${fen.error})`)
      continue
    }
    const start = new Chess(l.startFen)
    if (start.turn() !== playerColor(l)) errors.push(`${where}: startFen has the wrong side to move for playerColor ${l.playerColor}`)
    if (start.isGameOver()) errors.push(`${where}: startFen is already game over`)

    if (l.opponent.mode === 'scripted') {
      const { verdict, error } = replaySolution(l)
      if (verdict !== 'pass') errors.push(`${where}: solution does not pass (${error ?? verdict})`)
    } else if (!playUci(start, l.solution[0] ?? '')) {
      errors.push(`${where}: first solution move is illegal`)
    }
  }

  for (const l of lessons) {
    for (const n of l.next) if (!ids.has(n)) errors.push(`lesson "${l.id}": unknown next lesson "${n}"`)
  }
  return errors
}
