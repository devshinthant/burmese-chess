import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js'
import { useMemo, useState, type CSSProperties } from 'react'
import { HIGHLIGHT } from './Board'

export interface MoveRequest {
  from: Square
  to: Square
  promotion?: PieceSymbol
}

interface Options {
  fen: string
  /** Whose pieces the user may move; null disables input. */
  side: Color | null
  onMove: (move: MoveRequest) => void
}

/**
 * Tap-to-move and drag-to-move on top of the board, with legal-move dots and a
 * promotion choice. Phones mostly tap, so tapping is first-class.
 */
export function useMoveInput({ fen, side, onMove }: Options) {
  const [selected, setSelected] = useState<Square | null>(null)
  const [promotion, setPromotion] = useState<{ from: Square; to: Square } | null>(null)
  const [lastFen, setLastFen] = useState(fen)
  if (fen !== lastFen) {
    setLastFen(fen)
    setSelected(null)
    setPromotion(null)
  }

  const legal = useMemo(() => {
    const chess = new Chess(fen)
    return side && chess.turn() === side ? chess.moves({ verbose: true }) : []
  }, [fen, side])

  const attempt = (from: Square, to: Square): boolean => {
    const matches = legal.filter((m) => m.from === from && m.to === to)
    if (matches.length === 0) return false
    setSelected(null)
    if (matches.some((m) => m.promotion)) setPromotion({ from, to })
    else onMove({ from, to })
    return true
  }

  const onSquareClick = (square: string) => {
    const sq = square as Square
    if (selected && attempt(selected, sq)) return
    setSelected(legal.some((m) => m.from === sq) && sq !== selected ? sq : null)
  }

  const squareStyles: Record<string, CSSProperties> = {}
  if (selected) {
    squareStyles[selected] = HIGHLIGHT.selected
    for (const m of legal.filter((m) => m.from === selected)) squareStyles[m.to] = m.captured ? HIGHLIGHT.capture : HIGHLIGHT.target
  }

  return {
    squareStyles,
    onSquareClick,
    onDrop: (from: string, to: string) => attempt(from as Square, to as Square),
    canDrag: (pieceType: string) => side !== null && legal.length > 0 && pieceType[0] === side,
    promotion,
    choosePromotion: (piece: PieceSymbol) => {
      if (promotion) onMove({ ...promotion, promotion: piece })
      setPromotion(null)
    },
    cancelPromotion: () => setPromotion(null),
  }
}
