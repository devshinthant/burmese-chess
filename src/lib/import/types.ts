export type Site = 'chess.com' | 'lichess'

/** A game fetched from a chess site, ready to analyse. */
export interface ImportedGame {
  site: Site
  id: string
  url: string
  pgn: string
  white: string
  black: string
  /** "1-0", "0-1" or "½-½". */
  result: string
  /** Milliseconds since epoch. */
  date: number
  /** e.g. "blitz", "rapid". */
  speed: string
}

export type ImportErrorCode = 'invalid-username' | 'user-not-found' | 'game-not-found' | 'network' | 'unsupported'

export class ImportError extends Error {
  readonly code: ImportErrorCode
  constructor(code: ImportErrorCode) {
    super(code)
    this.code = code
  }
}

export type Fetch = typeof fetch
