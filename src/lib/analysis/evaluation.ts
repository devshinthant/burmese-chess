import type { Color } from 'chess.js'
import type { UciScore } from '../engine/uci'

/** Centipawns used to stand for a forced mate. */
export const MATE_CP = 10000

/**
 * A position's evaluation from White's point of view.
 * `cp` is always set (mates become ±(MATE_CP − moves)), so evaluations can be compared;
 * `mate` keeps the moves-to-mate for display (positive: White mates; 0: game over by mate).
 */
export interface Evaluation {
  cp: number
  mate: number | null
}

export function fromUci(score: UciScore, sideToMove: Color): Evaluation {
  const sign = sideToMove === 'w' ? 1 : -1
  if (score.type === 'cp') return { cp: sign * score.value, mate: null }
  if (score.value === 0) return checkmated(sideToMove)
  const mate = sign * score.value
  return { cp: Math.sign(mate) * (MATE_CP - Math.abs(mate)), mate }
}

/** The side to move has been checkmated. */
export function checkmated(sideToMove: Color): Evaluation {
  return { cp: sideToMove === 'w' ? -MATE_CP : MATE_CP, mate: 0 }
}

export const DRAWN: Evaluation = { cp: 0, mate: null }

/** For display: "+0.8", "−1.5", "M3", "−M2". */
export function formatEvaluation(e: Evaluation): string {
  if (e.mate !== null) return `${e.cp < 0 ? '−' : ''}M${Math.abs(e.mate)}`
  const pawns = e.cp / 100
  return `${pawns > 0 ? '+' : pawns < 0 ? '−' : ''}${Math.abs(pawns).toFixed(1)}`
}

/** 0–1 share of the bar for White, for an evaluation bar. */
export function whiteShare(e: Evaluation): number {
  if (e.mate !== null) return e.cp > 0 ? 1 : 0
  return 1 / (1 + Math.exp(-0.004 * e.cp))
}
