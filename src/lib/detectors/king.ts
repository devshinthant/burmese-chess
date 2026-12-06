import { fileOf, FILES, rankOf } from './board'
import type { Context } from './tactical'
import type { Feature } from './types'

export function detectCastling({ move }: Context): Feature[] {
  if (move.isKingsideCastle()) return [{ kind: 'castles', side: 'king' }]
  if (move.isQueensideCastle()) return [{ kind: 'castles', side: 'queen' }]
  return []
}

/** A king or rook move (not castling) that throws away castling rights. */
export function detectLosesCastling({ before, after, move }: Context): Feature[] {
  if (move.isKingsideCastle() || move.isQueensideCastle()) return []
  const had = before.getCastlingRights(move.color)
  const has = after.getCastlingRights(move.color)
  const lost = (had.k && !has.k) || (had.q && !has.q)
  return lost && (move.piece === 'k' || move.piece === 'r') ? [{ kind: 'loses-castling' }] : []
}

/** Pushing a pawn in front of a castled king. */
export function detectPawnShield({ before, move }: Context): Feature[] {
  if (move.piece !== 'p') return []
  const king = before
    .board()
    .flat()
    .find((p) => p?.type === 'k' && p.color === move.color)
  if (!king) return []
  const home = move.color === 'w' ? 1 : 8
  const kingFile = FILES.indexOf(fileOf(king.square))
  const castled = rankOf(king.square) === home && (kingFile >= 6 || kingFile <= 2)
  const pawnFile = FILES.indexOf(fileOf(move.from))
  const shieldRank = move.color === 'w' ? 2 : 7
  return castled && Math.abs(pawnFile - kingFile) <= 1 && rankOf(move.from) === shieldRank ? [{ kind: 'weakens-pawn-shield' }] : []
}
