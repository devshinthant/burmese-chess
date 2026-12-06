import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js'

export interface GameMove {
  /** 0-based index in the game. */
  ply: number
  san: string
  uci: string
  color: Color
  from: Square
  to: Square
  piece: PieceSymbol
  captured?: PieceSymbol
  promotion?: PieceSymbol
  fenBefore: string
  fenAfter: string
}

export interface ParsedGame {
  headers: Record<string, string>
  startFen: string
  moves: GameMove[]
}

export const toUci = (m: { from: string; to: string; promotion?: string }) => m.from + m.to + (m.promotion ?? '')

/** Parses a PGN; returns null when it is not a valid game with at least one move. */
export function parsePgn(pgn: string): ParsedGame | null {
  const chess = new Chess()
  try {
    chess.loadPgn(pgn.trim())
  } catch {
    return null
  }
  const history = chess.history({ verbose: true })
  if (history.length === 0) return null
  return {
    headers: chess.getHeaders() as Record<string, string>,
    startFen: history[0]!.before,
    moves: history.map((m, ply) => ({
      ply,
      san: m.san,
      uci: toUci(m),
      color: m.color,
      from: m.from,
      to: m.to,
      piece: m.piece,
      captured: m.captured,
      promotion: m.promotion,
      fenBefore: m.before,
      fenAfter: m.after,
    })),
  }
}

/** Position list: the start, then the position after each move (length = moves + 1). */
export function positions(game: ParsedGame): string[] {
  return [game.startFen, ...game.moves.map((m) => m.fenAfter)]
}

/** Turns a UCI move into SAN in the given position (null if illegal). */
export function uciToSan(fen: string, uci: string): string | null {
  try {
    const chess = new Chess(fen)
    return chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san
  } catch {
    return null
  }
}
