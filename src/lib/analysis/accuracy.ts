import type { Evaluation } from './evaluation'
import type { MoveReport } from './report'

/** Evaluations beyond ±10 pawns (and mates) count as a decided game. */
const CAP_CP = 1000

/** Chance of winning, 0–100, for the side the evaluation favours when positive (Lichess's formula). */
function winPercent(cp: number): number {
  const c = Math.max(-CAP_CP, Math.min(CAP_CP, cp))
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * c)) - 1)
}

function forMover(e: Evaluation, color: 'w' | 'b'): number {
  return color === 'w' ? e.cp : -e.cp
}

/** Accuracy of one move, 0–100: 100 when it keeps the winning chances, lower the more it drops them. */
export function moveAccuracy(r: MoveReport): number {
  const drop = winPercent(forMover(r.before.evaluation, r.move.color)) - winPercent(forMover(r.after.evaluation, r.move.color))
  const acc = 103.1668 * Math.exp(-0.04354 * Math.max(0, drop)) - 3.1669
  return Math.max(0, Math.min(100, acc))
}

/** A player's accuracy over the analysed moves (their average move accuracy), or null with no moves yet. */
export function gameAccuracy(reports: MoveReport[], color: 'w' | 'b'): number | null {
  const mine = reports.filter((r) => r.move.color === color)
  if (mine.length === 0) return null
  return mine.reduce((sum, r) => sum + moveAccuracy(r), 0) / mine.length
}
