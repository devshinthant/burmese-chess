import { describe, expect, it } from 'vitest'
import { findChessComGame, recentChessComGames } from './chesscom'
import { fetchLichessGame, recentLichessGames } from './lichess'
import { isValidUsername, parseGameLink } from './links'
import { ImportError, type Fetch } from './types'

/** A fake fetch that serves canned responses by URL prefix. */
function fakeFetch(routes: Record<string, { status?: number; body: unknown }>): Fetch & { calls: string[] } {
  const calls: string[] = []
  const f = (async (input: RequestInfo | URL) => {
    const url = String(input)
    calls.push(url)
    const key = Object.keys(routes).find((k) => url.startsWith(k))
    if (!key) return new Response('not found', { status: 404 })
    const { status = 200, body } = routes[key]!
    return new Response(typeof body === 'string' ? body : JSON.stringify(body), { status })
  }) as Fetch & { calls: string[] }
  f.calls = calls
  return f
}

const PGN = '[White "a"]\n[Black "b"]\n\n1. e4 e5 *'
const API = 'https://api.chess.com/pub/player/kade_test'
const ccGame = (id: string, rules = 'chess') => ({
  url: `https://www.chess.com/game/live/${id}`,
  pgn: PGN,
  end_time: 1_700_000_000,
  time_class: 'blitz',
  rules,
  white: { username: 'kade_test', result: 'win' },
  black: { username: 'opponent', result: 'resigned' },
})

describe('parseGameLink', () => {
  it.each([
    ['https://www.chess.com/game/live/188829296990', { site: 'chess.com', id: '188829296990' }],
    ['https://chess.com/game/daily/123456789', { site: 'chess.com', id: '123456789' }],
    ['https://www.chess.com/analysis/game/live/98765432?tab=review', { site: 'chess.com', id: '98765432' }],
    ['https://lichess.org/abcdEFGH', { site: 'lichess', id: 'abcdEFGH' }],
    ['https://lichess.org/abcdEFGHijkl', { site: 'lichess', id: 'abcdEFGH' }],
    ['https://lichess.org/abcdEFGH/black#12', { site: 'lichess', id: 'abcdEFGH' }],
  ])('recognises %s', (link, expected) => {
    expect(parseGameLink(link)).toEqual(expected)
  })

  it.each(['1. e4 e5', 'https://example.com/game/live/123456', 'https://lichess.org/@/someone', 'https://www.chess.com/member/someone'])(
    'rejects %s',
    (input) => expect(parseGameLink(input)).toBeNull(),
  )
})

describe('isValidUsername', () => {
  it('accepts normal names and rejects odd input', () => {
    expect(isValidUsername('chess.com', 'kade_test')).toBe(true)
    expect(isValidUsername('chess.com', 'ab')).toBe(false)
    expect(isValidUsername('lichess', '../etc')).toBe(false)
  })
})

describe('Chess.com import', () => {
  const routes = {
    [`${API}/games/archives`]: { body: { archives: [`${API}/games/2026/11`, `${API}/games/2026/12`] } },
    [`${API}/games/2026/12`]: { body: { games: [ccGame('111111'), ccGame('222222', 'chess960')] } },
    [`${API}/games/2026/11`]: { body: { games: [ccGame('333333')] } },
  }

  it('finds a game by id in recent archives, newest month first', async () => {
    const f = fakeFetch(routes)
    const game = await findChessComGame('333333', 'Kade_Test', 3, f)
    expect(game).toMatchObject({ site: 'chess.com', id: '333333', white: 'kade_test', result: '1-0', speed: 'blitz' })
    expect(f.calls[1]).toBe(`${API}/games/2026/12`)
  })

  it('lists recent standard games, skipping variants', async () => {
    const games = await recentChessComGames('kade_test', 15, fakeFetch(routes))
    expect(games.map((g) => g.id)).toEqual(['111111', '333333'])
  })

  it('reports a missing game and an unknown user', async () => {
    await expect(findChessComGame('999999', 'kade_test', 3, fakeFetch(routes))).rejects.toMatchObject({ code: 'game-not-found' })
    await expect(recentChessComGames('nobody_here', 15, fakeFetch(routes))).rejects.toMatchObject({ code: 'user-not-found' })
  })

  it('refuses invalid usernames without any request', async () => {
    const f = fakeFetch(routes)
    await expect(recentChessComGames('a/b', 15, f)).rejects.toBeInstanceOf(ImportError)
    expect(f.calls).toEqual([])
  })
})

describe('Lichess import', () => {
  const lichessGame = {
    id: 'abcdEFGH',
    createdAt: 1_700_000_000_000,
    speed: 'rapid',
    variant: 'standard',
    winner: 'black',
    players: { white: { user: { name: 'kade' } }, black: { aiLevel: 3 } },
    pgn: PGN,
  }

  it('fetches one game by id', async () => {
    const game = await fetchLichessGame('abcdEFGH', fakeFetch({ 'https://lichess.org/game/export/abcdEFGH': { body: lichessGame } }))
    expect(game).toMatchObject({ white: 'kade', black: 'Stockfish level 3', result: '0-1', url: 'https://lichess.org/abcdEFGH' })
  })

  it('reads the newline-delimited list of a user’s games', async () => {
    const body = [lichessGame, { ...lichessGame, id: 'zzzzzzzz', variant: 'chess960' }].map((g) => JSON.stringify(g)).join('\n') + '\n'
    const games = await recentLichessGames('kade', 15, fakeFetch({ 'https://lichess.org/api/games/user/kade': { body } }))
    expect(games.map((g) => g.id)).toEqual(['abcdEFGH'])
  })
})
