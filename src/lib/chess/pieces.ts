import type { PieceSymbol } from 'chess.js'
import type { TermId } from '../../i18n'

/** Usual teaching values; the king is priceless but given a large number for comparisons. */
export const PIECE_VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 }

export const PIECE_TERM: Record<PieceSymbol, TermId> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
}

export const COLOR_TERM = { w: 'white', b: 'black' } as const satisfies Record<'w' | 'b', TermId>
