/** Unicode chess pieces; the filled glyphs are used for both sides and coloured by fill. */
export const GLYPH = { king: '♚', queen: '♛', rook: '♜', bishop: '♝', knight: '♞', pawn: '♟' } as const
// U+FE0E asks for text (not emoji) presentation, which some phones need for the pawn.
export const TEXT_STYLE = '︎'
