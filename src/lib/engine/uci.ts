/** A score as the engine reports it: from the point of view of the side to move. */
export interface UciScore {
  type: 'cp' | 'mate'
  value: number
}

export interface UciInfo {
  depth: number
  multipv: number
  score: UciScore
  pv: string[]
}

/** Parses an `info` line that carries a score; returns null for other lines. */
export function parseInfo(line: string): UciInfo | null {
  if (!line.startsWith('info ') || !line.includes(' score ')) return null
  const tokens = line.split(/\s+/)
  const at = (name: string) => tokens.indexOf(name)
  const num = (name: string, fallback: number) => {
    const i = at(name)
    return i === -1 ? fallback : Number(tokens[i + 1])
  }
  const s = at('score')
  const type = tokens[s + 1]
  if (type !== 'cp' && type !== 'mate') return null
  // Bound scores (lowerbound/upperbound) come mid-search; skip them.
  if (tokens[s + 3] === 'lowerbound' || tokens[s + 3] === 'upperbound') return null
  const pvAt = at('pv')
  return {
    depth: num('depth', 0),
    multipv: num('multipv', 1),
    score: { type, value: Number(tokens[s + 2]) },
    pv: pvAt === -1 ? [] : tokens.slice(pvAt + 1),
  }
}

/** Parses `bestmove e2e4 ponder e7e5`; `(none)` (no legal move) becomes null. */
export function parseBestMove(line: string): { bestMove: string | null } | null {
  const m = /^bestmove (\S+)/.exec(line)
  if (!m) return null
  return { bestMove: m[1] === '(none)' ? null : m[1]! }
}
