import type { PieceSymbol, Square } from 'chess.js'
import type { TermId } from '../../i18n'
import type { Level, LocalText } from '../concepts/types'

/**
 * How a lesson is won. `maxMoves` counts the learner's moves; once used up without passing, the
 * attempt fails and the learner's last move is undone.
 */
export type SuccessRule =
  /** The learner checkmates the opponent. */
  | { type: 'checkmate'; params: { maxMoves: number } }
  /** The learner gives check. */
  | { type: 'give-check'; params: { maxMoves: number } }
  /** One of the learner's pieces of this type stands on the square. */
  | { type: 'piece-on-square'; params: { piece: PieceSymbol; square: Square; maxMoves: number } }
  /** The learner is `amount` points of material up on the start, after the opponent's reply. */
  | { type: 'material-gain'; params: { amount: number; maxMoves: number } }
  /** The learner makes `moves` moves without being mated or losing more than `maxMaterialLoss`. */
  | { type: 'survive-n-moves'; params: { moves: number; maxMaterialLoss: number } }

/** One learner move of a scripted lesson. */
export interface ScriptStep {
  /** Accepted learner moves (UCI). Omitted: any move the success rule doesn't fail. */
  expect?: string[]
  /** The opponent's answer (UCI). Omitted or illegal: the engine answers. */
  reply?: string
}

export interface Lesson {
  id: string
  conceptId: TermId
  level: Level
  title: LocalText
  instructions: LocalText
  startFen: string
  playerColor: 'white' | 'black'
  opponent: { mode: 'scripted' | 'engine'; skill: number; script?: ScriptStep[] }
  /** One correct line of learner moves (UCI). Shown as the last hint, and replayed by the tests. */
  solution: string[]
  hints: LocalText[]
  success: SuccessRule
  feedback: { onGoodMove: LocalText; onWrongMove: LocalText }
  next: string[]
}

export type Verdict = 'pass' | 'fail' | 'pending'
