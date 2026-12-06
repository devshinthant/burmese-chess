import type { Color } from 'chess.js'
import type { Evaluation } from './evaluation'

export type MoveClass = 'best' | 'good' | 'inaccuracy' | 'mistake' | 'blunder'

/** Centipawn losses at which a move becomes an inaccuracy, mistake or blunder. */
export interface Thresholds {
  inaccuracy: number
  mistake: number
  blunder: number
}

export const DEFAULT_THRESHOLDS: Thresholds = { inaccuracy: 50, mistake: 100, blunder: 300 }

/**
 * Evaluations are capped before comparing, so that "winning by a lot" and
 * "winning by even more" (or a mate) do not count as a loss.
 */
export const EVAL_CAP = 1000

const capped = (cp: number) => Math.max(-EVAL_CAP, Math.min(EVAL_CAP, cp))

/** How much worse the mover's position got, in centipawns (never negative). */
export function centipawnLoss(before: Evaluation, after: Evaluation, mover: Color): number {
  const sign = mover === 'w' ? 1 : -1
  return Math.max(0, sign * (capped(before.cp) - capped(after.cp)))
}

export function classifyMove(loss: number, isBest: boolean, t: Thresholds = DEFAULT_THRESHOLDS): MoveClass {
  if (isBest) return 'best'
  if (loss >= t.blunder) return 'blunder'
  if (loss >= t.mistake) return 'mistake'
  if (loss >= t.inaccuracy) return 'inaccuracy'
  return 'good'
}

/** Critical moves get a full explanation. */
export function isCritical(cls: MoveClass): boolean {
  return cls === 'mistake' || cls === 'blunder'
}
