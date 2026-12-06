import type { CSSProperties } from 'react'
import { Chessboard } from 'react-chessboard'
import type { Arrow, PieceDropHandlerArgs, SquareHandlerArgs } from 'react-chessboard'

export type { Arrow }

export const HIGHLIGHT = {
  lastMove: { backgroundColor: 'rgba(192, 138, 36, 0.45)' },
  selected: { backgroundColor: 'rgba(47, 111, 94, 0.45)' },
  target: { background: 'radial-gradient(circle, rgba(42,26,20,0.28) 22%, transparent 24%)' },
  capture: { background: 'radial-gradient(circle, transparent 58%, rgba(42,26,20,0.28) 60%)' },
  danger: { backgroundColor: 'rgba(142, 31, 26, 0.45)' },
  goal: { boxShadow: 'inset 0 0 0 4px rgba(192, 138, 36, 0.95)' },
} satisfies Record<string, CSSProperties>

export const ARROW = {
  best: 'rgba(47, 111, 94, 0.85)',
  threat: 'rgba(142, 31, 26, 0.8)',
  hint: 'rgba(192, 138, 36, 0.9)',
}

interface Props {
  id: string
  fen: string
  orientation?: 'white' | 'black'
  arrows?: Arrow[]
  squareStyles?: Record<string, CSSProperties>
  /** When given, pieces can be dragged; return true to accept the move. */
  onMove?: (from: string, to: string) => boolean
  onSquareClick?: (square: string) => void
  canDrag?: (pieceType: string) => boolean
}

/** The app's chessboard, in the lacquer palette. Fills its container's width. */
export function Board({ id, fen, orientation = 'white', arrows = [], squareStyles = {}, onMove, onSquareClick, canDrag }: Props) {
  return (
    <div className="aspect-square w-full overflow-hidden rounded-xl shadow-[0_12px_28px_rgba(101,20,16,0.25)] ring-4 ring-lacquer-deep">
      <Chessboard
        options={{
          id,
          position: fen,
          boardOrientation: orientation,
          arrows,
          squareStyles,
          allowDrawingArrows: false,
          allowDragging: Boolean(onMove),
          animationDurationInMs: 180,
          lightSquareStyle: { backgroundColor: '#f3e4c6' },
          darkSquareStyle: { backgroundColor: '#b5654a' },
          lightSquareNotationStyle: { color: '#b5654a', fontWeight: 700 },
          darkSquareNotationStyle: { color: '#f3e4c6', fontWeight: 700 },
          dropSquareStyle: { boxShadow: 'inset 0 0 0 4px rgba(192, 138, 36, 0.9)' },
          canDragPiece: canDrag ? ({ piece }) => canDrag(piece.pieceType) : undefined,
          onPieceDrop: onMove
            ? ({ sourceSquare, targetSquare }: PieceDropHandlerArgs) => (targetSquare ? onMove(sourceSquare, targetSquare) : false)
            : undefined,
          onSquareClick: onSquareClick ? ({ square }: SquareHandlerArgs) => onSquareClick(square) : undefined,
        }}
      />
    </div>
  )
}
