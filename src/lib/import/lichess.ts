import { isValidUsername } from './links'
import { ImportError, type Fetch, type ImportedGame } from './types'

// Lichess public API (https://lichess.org/api). It allows browser requests.
const API = 'https://lichess.org'

interface LichessGame {
  id: string
  createdAt: number
  speed: string
  variant: string
  winner?: 'white' | 'black'
  players: { white: { user?: { name: string }; aiLevel?: number }; black: { user?: { name: string }; aiLevel?: number } }
  pgn?: string
}

const name = (p: LichessGame['players']['white']) => p.user?.name ?? (p.aiLevel ? `Stockfish level ${p.aiLevel}` : 'Anonymous')

function toImported(g: LichessGame): ImportedGame | null {
  if (g.variant !== 'standard' || !g.pgn) return null
  return {
    site: 'lichess',
    id: g.id,
    url: `${API}/${g.id}`,
    pgn: g.pgn,
    white: name(g.players.white),
    black: name(g.players.black),
    result: g.winner === 'white' ? '1-0' : g.winner === 'black' ? '0-1' : '½-½',
    date: g.createdAt,
    speed: g.speed,
  }
}

async function request(f: Fetch, url: string, accept: string): Promise<Response> {
  let res: Response
  try {
    res = await f(url, { headers: { Accept: accept } })
  } catch {
    throw new ImportError('network')
  }
  if (res.status === 404) throw new ImportError(url.includes('/game/') ? 'game-not-found' : 'user-not-found')
  if (!res.ok) throw new ImportError('network')
  return res
}

export async function recentLichessGames(username: string, limit = 15, f: Fetch = fetch): Promise<ImportedGame[]> {
  if (!isValidUsername('lichess', username)) throw new ImportError('invalid-username')
  const params = new URLSearchParams({ max: String(limit), pgnInJson: 'true', clocks: 'false', evals: 'false', opening: 'false' })
  const res = await request(f, `${API}/api/games/user/${encodeURIComponent(username.trim())}?${params}`, 'application/x-ndjson')
  const lines = (await res.text()).split('\n').filter((l) => l.trim())
  return lines.map((l) => toImported(JSON.parse(l) as LichessGame)).filter((g): g is ImportedGame => g !== null)
}

export async function fetchLichessGame(id: string, f: Fetch = fetch): Promise<ImportedGame> {
  if (!/^[a-zA-Z0-9]{8}$/.test(id)) throw new ImportError('game-not-found')
  const params = new URLSearchParams({ pgnInJson: 'true', clocks: 'false', evals: 'false' })
  const res = await request(f, `${API}/game/export/${id}?${params}`, 'application/json')
  const game = toImported((await res.json()) as LichessGame)
  if (!game) throw new ImportError('unsupported')
  return game
}
