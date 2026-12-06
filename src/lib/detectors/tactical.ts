import type { Chess, Color, Move, Square } from 'chess.js'
import { opposite, pieceAt, piecesOf, rankOf, squareAt, FILES, fileOf, hangingPieces, mateInOne, value, withTurn } from './board'
import type { Feature, PieceRef } from './types'

export interface Context {
  before: Chess
  move: Move
  after: Chess
}

export function detectCapture({ before, move }: Context): Feature[] {
  if (!move.captured) return []
  const square = move.isEnPassant() ? (`${move.to[0]}${move.from[1]}` as Square) : move.to
  const captured: PieceRef = { square, type: move.captured, color: opposite(move.color) }
  const defenders = before.attackers(square, captured.color).filter((sq) => sq !== move.from)
  return [{ kind: 'capture', captured, free: defenders.length === 0 || value(move.captured) > value(move.piece) }]
}

export function detectCheck({ after, move }: Context): Feature[] {
  if (after.isCheckmate()) {
    const home = move.color === 'w' ? 8 : 1
    const backRank = (move.piece === 'r' || move.piece === 'q') && rankOf(move.to) === home
    return [{ kind: 'checkmate', backRank }]
  }
  return after.inCheck() ? [{ kind: 'check' }] : []
}

/** After the move, could the mover mate next turn if the opponent did nothing? */
export function detectMateThreat({ after, move }: Context): Feature[] {
  if (after.inCheck() || after.isGameOver()) return []
  const again = withTurn(after.fen(), move.color)
  const san = again && mateInOne(again)
  return san ? [{ kind: 'mate-threat', san }] : []
}

/** The mover's own pieces that the opponent can now win. */
export function detectHanging({ after, move }: Context): Feature[] {
  return hangingPieces(after, move.color).map((h) => ({ kind: 'hanging' as const, ...h }))
}

/** The moved piece attacks two or more worthwhile targets at once. */
export function detectFork({ after, move }: Context): Feature[] {
  const attacker = pieceAt(after, move.to)!
  const them = opposite(move.color)
  const targets = piecesOf(after, them).filter((t) => {
    if (!after.attackers(t.square, move.color).includes(move.to)) return false
    // Pawns are not worth calling fork targets; a fork hits pieces (or the king).
    if (t.type === 'p') return false
    if (t.type === 'k') return true
    return value(t.type) > value(attacker.type) || after.attackers(t.square, them).length === 0
  })
  return targets.length >= 2 ? [{ kind: 'fork', attacker, targets: targets.sort((a, b) => value(b.type) - value(a.type)) }] : []
}

const DIRECTIONS: Record<'b' | 'r' | 'q', [number, number][]> = {
  b: [[1, 1], [1, -1], [-1, 1], [-1, -1]],
  r: [[1, 0], [-1, 0], [0, 1], [0, -1]],
  q: [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]],
}

/** All pins that `color`'s bishops, rooks and queens hold over the other side. */
export function pinsBy(chess: Chess, color: Color) {
  const pins: { pinner: PieceRef; pinned: PieceRef; behind: PieceRef }[] = []
  for (const pinner of piecesOf(chess, color)) {
    if (pinner.type !== 'b' && pinner.type !== 'r' && pinner.type !== 'q') continue
    for (const [df, dr] of DIRECTIONS[pinner.type]) {
      let f = FILES.indexOf(fileOf(pinner.square)) + df
      let r = rankOf(pinner.square) + dr
      let first: PieceRef | null = null
      for (let sq = squareAt(f, r); sq; f += df, r += dr, sq = squareAt(f, r)) {
        const p = pieceAt(chess, sq)
        if (!p) continue
        if (p.color === color) break
        if (!first) {
          if (p.type === 'k') break
          first = p
          continue
        }
        if (p.type === 'k' || value(p.type) > value(first.type)) pins.push({ pinner, pinned: first, behind: p })
        break
      }
    }
  }
  return pins
}


/** Pins the move creates (by the moved piece, or by uncovering a line). */
export function detectPin({ before, after, move }: Context): Feature[] {
  const key = (p: { pinner: PieceRef; pinned: PieceRef }) => `${p.pinner.square}-${p.pinned.square}`
  const existing = new Set(pinsBy(before, move.color).map(key))
  return pinsBy(after, move.color)
    .filter((p) => !existing.has(key(p)))
    .map((p) => ({ kind: 'pin' as const, ...p }))
}

