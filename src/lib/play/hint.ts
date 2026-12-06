import { Chess } from 'chess.js'
import type { TermId } from '../../i18n'
import { PIECE_TERM } from '../chess/pieces'
import { detectMove, has, hangingPieces } from '../detectors'
import type { Message } from '../explain/explain'

export interface Hint {
  /** The idea, said without giving the move away. */
  idea: Message
  conceptIds: TermId[]
}

/**
 * Picks the idea behind the engine's best move, or the danger the player faces,
 * from detected features only.
 */
export function chooseHint(fen: string, bestUci: string | null): Hint {
  const chess = new Chess(fen)
  const best = bestUci ? detectMove(fen, bestUci) : null
  const f = best?.features ?? []

  if (has(f, 'checkmate')) return { idea: { key: 'hint.mate' }, conceptIds: ['checkmate'] }

  // A piece of ours under attack matters more than most ideas, unless the best move wins a piece back.
  const danger = hangingPieces(chess, chess.turn())[0]
  const capture = has(f, 'capture')
  if (danger && !capture?.free) {
    return {
      idea: { key: 'hint.underAttack', params: { piece: { term: PIECE_TERM[danger.piece.type] }, square: danger.piece.square } },
      conceptIds: ['hanging-piece', 'defending'],
    }
  }
  if (has(f, 'fork')) return { idea: { key: 'hint.fork' }, conceptIds: ['fork'] }
  if (capture?.free) return { idea: { key: 'hint.freePiece' }, conceptIds: ['hanging-piece'] }
  if (has(f, 'pin')) return { idea: { key: 'hint.pin' }, conceptIds: ['pin'] }
  if (has(f, 'mate-threat')) return { idea: { key: 'hint.threat' }, conceptIds: ['threat'] }
  if (has(f, 'castles')) return { idea: { key: 'hint.castle' }, conceptIds: ['castling', 'king-safety'] }
  if (has(f, 'check')) return { idea: { key: 'hint.check' }, conceptIds: ['check'] }
  if (has(f, 'develops')) return { idea: { key: 'hint.develop' }, conceptIds: ['development'] }
  if (has(f, 'controls-center')) return { idea: { key: 'hint.center' }, conceptIds: ['center-control'] }
  if (capture) return { idea: { key: 'hint.capture' }, conceptIds: ['trade'] }
  return { idea: { key: 'hint.general' }, conceptIds: [] }
}
