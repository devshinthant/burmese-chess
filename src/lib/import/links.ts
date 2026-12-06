import type { Site } from './types'

export interface GameLink {
  site: Site
  id: string
}

/** Recognises Chess.com and Lichess game links. Anything else returns null. */
export function parseGameLink(input: string): GameLink | null {
  let url: URL
  try {
    url = new URL(input.trim())
  } catch {
    return null
  }
  const host = url.hostname.replace(/^www\./, '').replace(/^m\./, '')
  const parts = url.pathname.split('/').filter(Boolean)

  if (host === 'chess.com') {
    // /game/live/123, /game/daily/123, /live/game/123, /analysis/game/live/123, /game/123
    const id = parts.find((p) => /^\d{5,}$/.test(p))
    return id ? { site: 'chess.com', id } : null
  }
  if (host === 'lichess.org') {
    // /abcdEFGH, /abcdEFGHijkl (player view), /abcdEFGH/black
    const first = parts[0]
    if (first && /^[a-zA-Z0-9]{8}([a-zA-Z0-9]{4})?$/.test(first)) return { site: 'lichess', id: first.slice(0, 8) }
    return null
  }
  return null
}

const USERNAME = { 'chess.com': /^[a-zA-Z0-9_-]{3,25}$/, lichess: /^[a-zA-Z0-9_-]{2,30}$/ } as const

export function isValidUsername(site: Site, name: string): boolean {
  return USERNAME[site].test(name.trim())
}
