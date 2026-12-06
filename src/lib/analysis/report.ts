import { centipawnLoss, classifyMove, DEFAULT_THRESHOLDS, isCritical, type MoveClass, type Thresholds } from './classify'
import type { Evaluation } from './evaluation'
import type { GameMove } from './game'

/** What the engine said about one position. */
export interface PositionEval {
  evaluation: Evaluation
  /** Engine's best move in UCI, null when the game is over. */
  bestMove: string | null
  pv: string[]
}

export interface MoveReport {
  move: GameMove
  before: PositionEval
  after: PositionEval
  loss: number
  classification: MoveClass
  critical: boolean
}

/** Combines moves with the evaluations of the positions around them. `evals[i]` is the position before move i. */
export function buildReports(moves: GameMove[], evals: PositionEval[], thresholds: Thresholds = DEFAULT_THRESHOLDS): MoveReport[] {
  return moves.flatMap((move, i) => {
    const before = evals[i]
    const after = evals[i + 1]
    if (!before || !after) return []
    const loss = centipawnLoss(before.evaluation, after.evaluation, move.color)
    const classification = classifyMove(loss, before.bestMove === move.uci, thresholds)
    return [{ move, before, after, loss, classification, critical: isCritical(classification) }]
  })
}

export type ClassCounts = Record<MoveClass, number>

export function countByClass(reports: MoveReport[], color: 'w' | 'b'): ClassCounts {
  const counts: ClassCounts = { best: 0, good: 0, inaccuracy: 0, mistake: 0, blunder: 0 }
  for (const r of reports) if (r.move.color === color) counts[r.classification]++
  return counts
}
