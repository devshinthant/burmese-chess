import type { CSSProperties } from 'react'
import { Chessboard } from 'react-chessboard'
import type { Arrow, PieceDropHandlerArgs, SquareHandlerArgs } from 'react-chessboard'

export type { Arrow }

export const HIGHLIGHT = {
  lastMove: { backgroundColor: 'rgba(250, 204, 21, 0.42)' },
  selected: { backgroundColor: 'rgba(15, 118, 110, 0.4)' },
  target: { background: 'radial-gradient(circle, rgba(9,9,11,0.22) 22%, transparent 24%)' },
  capture: { background: 'radial-gradient(circle, transparent 58%, rgba(9,9,11,0.22) 60%)' },
  danger: { backgroundColor: 'rgba(220, 38, 38, 0.42)' },
  goal: { boxShadow: 'inset 0 0 0 4px rgba(15, 118, 110, 0.9)' },
} satisfies Record<string, CSSProperties>

export const ARROW = {
  best: 'rgba(15, 118, 110, 0.85)',
  threat: 'rgba(220, 38, 38, 0.8)',
  hint: 'rgba(217, 119, 6, 0.9)',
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

/** The app's chessboard. Fills its container's width. */
export function Board({ id, fen, orientation = 'white', arrows = [], squareStyles = {}, onMove, onSquareClick, canDrag }: Props) {
  return (
    <div className="aspect-square w-full overflow-hidden rounded-lg border border-border shadow-sm">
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
          lightSquareStyle: { backgroundColor: 'var(--color-square-light)' },
          darkSquareStyle: { backgroundColor: 'var(--color-square-dark)' },
          lightSquareNotationStyle: { color: 'var(--color-square-dark)', fontWeight: 600 },
          darkSquareNotationStyle: { color: 'var(--color-square-light)', fontWeight: 600 },
          dropSquareStyle: { boxShadow: 'inset 0 0 0 4px rgba(15, 118, 110, 0.8)' },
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
