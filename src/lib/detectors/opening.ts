import { pieceAt, rankOf } from './board'
import type { Context } from './tactical'
import type { Feature } from './types'

const CENTER = ['d4', 'e4', 'd5', 'e5']
const KNIGHT_CENTER = ['c3', 'f3', 'c6', 'f6']
/** Openings only: the first 12 moves. */
const inOpening = (c: Context) => c.before.moveNumber() <= 12

export function detectDevelopment(c: Context): Feature[] {
  const { move } = c
  const home = move.color === 'w' ? 1 : 8
  if (!inOpening(c) || (move.piece !== 'n' && move.piece !== 'b') || rankOf(move.from) !== home) return []
  return [{ kind: 'develops', piece: pieceAt(c.after, move.to)! }]
}

export function detectCenter(c: Context): Feature[] {
  const { move } = c
  if (!inOpening(c)) return []
  const pawn = move.piece === 'p' && CENTER.includes(move.to)
  const knight = move.piece === 'n' && KNIGHT_CENTER.includes(move.to)
  return pawn || knight ? [{ kind: 'controls-center' }] : []
}

/** Queen out in the first six moves while at least two minor pieces are still at home. */
export function detectEarlyQueen(c: Context): Feature[] {
  const { move, before } = c
  if (move.piece !== 'q' || before.moveNumber() > 6) return []
  const homes = move.color === 'w' ? ['b1', 'c1', 'f1', 'g1'] : ['b8', 'c8', 'f8', 'g8']
  const atHome = homes.filter((sq) => {
    const p = before.get(sq as never)
    return p && p.color === move.color && (p.type === 'n' || p.type === 'b')
  }).length
  return atHome >= 2 ? [{ kind: 'early-queen' }] : []
}
