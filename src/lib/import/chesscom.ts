import { isValidUsername } from './links'
import { ImportError, type Fetch, type ImportedGame } from './types'

// Chess.com's published API (https://www.chess.com/news/view/published-data-api). It allows browser requests.
const API = 'https://api.chess.com/pub/player'

interface ChessComPlayer {
  username: string
  result: string
}

interface ChessComGame {
  url: string
  pgn?: string
  end_time: number
  time_class: string
  rules: string
  white: ChessComPlayer
  black: ChessComPlayer
}

async function getJson<T>(f: Fetch, url: string): Promise<T> {
  let res: Response
  try {
    res = await f(url)
  } catch {
    throw new ImportError('network')
  }
  if (res.status === 404) throw new ImportError('user-not-found')
  if (!res.ok) throw new ImportError('network')
  return (await res.json()) as T
}

function toImported(g: ChessComGame): ImportedGame | null {
  // Only standard chess with a PGN can be analysed (no Chess960 or other variants).
  if (g.rules !== 'chess' || !g.pgn) return null
  // The link is shown to users, so only keep it if it really points at chess.com.
  const id = g.url.split('/').pop() ?? ''
  const url = /^https:\/\/www\.chess\.com\/game\/(live|daily)\/\d+$/.test(g.url) ? g.url : `https://www.chess.com/game/live/${id}`
  const result = g.white.result === 'win' ? '1-0' : g.black.result === 'win' ? '0-1' : '½-½'
  return {
    site: 'chess.com',
    id,
    url,
    pgn: g.pgn,
    white: g.white.username,
    black: g.black.username,
    result,
    date: g.end_time * 1000,
    speed: g.time_class,
  }
}

async function monthlyArchives(f: Fetch, username: string): Promise<string[]> {
  if (!isValidUsername('chess.com', username)) throw new ImportError('invalid-username')
  const { archives } = await getJson<{ archives: string[] }>(f, `${API}/${encodeURIComponent(username.trim().toLowerCase())}/games/archives`)
  return archives.slice().reverse()
}

async function gamesInMonth(f: Fetch, archiveUrl: string): Promise<ImportedGame[]> {
  // Archive URLs come from the API response; only follow ones on the API host.
  if (!archiveUrl.startsWith(`${API}/`)) return []
  const { games } = await getJson<{ games: ChessComGame[] }>(f, archiveUrl)
  return games.map(toImported).filter((g): g is ImportedGame => g !== null).reverse()
}

/** The player's most recent standard games, newest first. */
export async function recentChessComGames(username: string, limit = 15, f: Fetch = fetch): Promise<ImportedGame[]> {
  const out: ImportedGame[] = []
  for (const archive of (await monthlyArchives(f, username)).slice(0, 3)) {
    out.push(...(await gamesInMonth(f, archive)))
    if (out.length >= limit) break
  }
  return out.slice(0, limit)
}

/**
 * Finds a game by its id. Chess.com's public API has no "game by id" request, so we look
 * through one player's recent monthly archives for it.
 */
export async function findChessComGame(id: string, username: string, months = 3, f: Fetch = fetch): Promise<ImportedGame> {
  for (const archive of (await monthlyArchives(f, username)).slice(0, months)) {
    const game = (await gamesInMonth(f, archive)).find((g) => g.id === id)
    if (game) return game
  }
  throw new ImportError('game-not-found')
}
