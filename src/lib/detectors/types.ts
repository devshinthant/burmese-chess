import type { Color, PieceSymbol, Square } from 'chess.js'

export interface PieceRef {
  square: Square
  type: PieceSymbol
  color: Color
}

/**
 * A concrete fact about a move, found by code (never guessed). Explanations are built
 * only from these, plus the engine's moves and evaluations.
 */
export type Feature =
  // Tactics
  | { kind: 'capture'; captured: PieceRef; free: boolean }
  | { kind: 'check' }
  | { kind: 'checkmate'; backRank: boolean }
  | { kind: 'mate-threat'; san: string }
  | { kind: 'hanging'; piece: PieceRef; attackers: PieceRef[]; defended: boolean }
  | { kind: 'fork'; attacker: PieceRef; targets: PieceRef[] }
  | { kind: 'pin'; pinner: PieceRef; pinned: PieceRef; behind: PieceRef }
  // King safety
  | { kind: 'castles'; side: 'king' | 'queen' }
  | { kind: 'loses-castling' }
  | { kind: 'weakens-pawn-shield' }
  // Opening
  | { kind: 'develops'; piece: PieceRef }
  | { kind: 'controls-center' }
  | { kind: 'early-queen' }
  // Positional
  | { kind: 'open-file'; piece: PieceRef; semi: boolean }
  | { kind: 'creates-passed-pawn'; square: Square }
  | { kind: 'isolates-pawn'; square: Square; whose: 'own' | 'opponent' }
  | { kind: 'doubles-pawns'; file: string; whose: 'own' | 'opponent' }
  | { kind: 'outpost'; piece: PieceRef }
  | { kind: 'gives-up-bishop-pair' }

export type FeatureKind = Feature['kind']
