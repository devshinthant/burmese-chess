import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js'
import { PIECE_VALUE } from '../chess/pieces'
import type { PieceRef } from './types'

export const FILES = 'abcdefgh'
export const opposite = (c: Color): Color => (c === 'w' ? 'b' : 'w')
export const fileOf = (sq: Square) => sq[0]!
export const rankOf = (sq: Square) => Number(sq[1])
export const squareAt = (file: number, rank: number): Square | null =>
  file >= 0 && file < 8 && rank >= 1 && rank <= 8 ? (`${FILES[file]}${rank}` as Square) : null
export const value = (t: PieceSymbol) => PIECE_VALUE[t]

export function pieceAt(chess: Chess, square: Square): PieceRef | null {
  const p = chess.get(square)
  return p ? { square, type: p.type, color: p.color } : null
}

export function piecesOf(chess: Chess, color: Color): PieceRef[] {
  return chess
    .board()
    .flat()
    .filter((p): p is NonNullable<typeof p> => p !== null && p.color === color)
    .map((p) => ({ square: p.square, type: p.type, color: p.color }))
}

export function attackersOf(chess: Chess, square: Square, by: Color): PieceRef[] {
  return chess.attackers(square, by).map((sq) => pieceAt(chess, sq)!)
}

/**
 * Pieces of `color` that can be won: attacked and undefended, or attacked by a cheaper piece.
 * Kings are excluded (that is check). Most valuable first.
 */
export function hangingPieces(chess: Chess, color: Color) {
  const out: { piece: PieceRef; attackers: PieceRef[]; defended: boolean }[] = []
  for (const piece of piecesOf(chess, color)) {
    if (piece.type === 'k') continue
    const attackers = attackersOf(chess, piece.square, opposite(color))
    if (attackers.length === 0) continue
    const defended = chess.attackers(piece.square, color).length > 0
    const cheapest = Math.min(...attackers.map((a) => value(a.type)))
    if (!defended || cheapest < value(piece.type)) out.push({ piece, attackers, defended })
  }
  return out.sort((a, b) => value(b.piece.type) - value(a.piece.type))
}

/** The same position with the other side to move (a "null move"), or null if that is illegal. */
export function withTurn(fen: string, turn: Color): Chess | null {
  const parts = fen.split(' ')
  parts[1] = turn
  parts[3] = '-'
  try {
    return new Chess(parts.join(' '))
  } catch {
    return null
  }
}

/** A mating move for the side to move, if there is one. */
export function mateInOne(chess: Chess): string | null {
  for (const m of chess.moves({ verbose: true })) {
    const next = new Chess(m.after)
    if (next.isCheckmate()) return m.san
  }
  return null
}
