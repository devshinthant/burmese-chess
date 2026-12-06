import { Chess, type Move } from 'chess.js'
import { detectCastling, detectLosesCastling, detectPawnShield } from './king'
import { detectCenter, detectDevelopment, detectEarlyQueen } from './opening'
import { detectCapture, detectCheck, detectFork, detectHanging, detectMateThreat, detectPin, type Context } from './tactical'
import type { Feature } from './types'

export type { Feature, FeatureKind, PieceRef } from './types'
export { hangingPieces } from './board'

type Detector = (c: Context) => Feature[]

const DETECTORS: Detector[] = [
  detectCapture,
  detectCheck,
  detectMateThreat,
  detectHanging,
  detectFork,
  detectPin,
  detectCastling,
  detectLosesCastling,
  detectPawnShield,
  detectDevelopment,
  detectCenter,
  detectEarlyQueen,
]

/** Positional detectors register here (kept separate so the list stays readable). */
export function registerDetectors(...more: Detector[]): void {
  DETECTORS.push(...more)
}

/** The brief's signature: `(fenBefore, move, fenAfter) => Feature[]`. */
export function detect(fenBefore: string, move: Move, fenAfter: string): Feature[] {
  const context: Context = { before: new Chess(fenBefore), move, after: new Chess(fenAfter) }
  return DETECTORS.flatMap((d) => d(context))
}

export interface DetectedMove {
  san: string
  move: Move
  fenAfter: string
  features: Feature[]
}

/** Plays a UCI move from a position and detects its features; null if the move is illegal. */
export function detectMove(fenBefore: string, uci: string): DetectedMove | null {
  const chess = new Chess(fenBefore)
  let move: Move
  try {
    move = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
  } catch {
    return null
  }
  return { san: move.san, move, fenAfter: move.after, features: detect(fenBefore, move, move.after) }
}

export function has<K extends Feature['kind']>(features: Feature[], kind: K): Extract<Feature, { kind: K }> | undefined {
  return features.find((f): f is Extract<Feature, { kind: K }> => f.kind === kind)
}
