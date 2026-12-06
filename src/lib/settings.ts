import { useSyncExternalStore } from 'react'

export interface Settings {
  /** Beginner mode hides raw evaluation numbers (false = beginner). */
  showNumbers: boolean
  /** Remembered on this device so games can be fetched without retyping. */
  chessComUsername: string
  lichessUsername: string
  importSite: 'chess.com' | 'lichess'
}

const KEY = 'bcc.settings'
const DEFAULTS: Settings = { showNumbers: false, chessComUsername: '', lichessUsername: '', importSite: 'chess.com' }
const listeners = new Set<() => void>()

function read(): Settings {
  try {
    return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>) }
  } catch {
    return DEFAULTS
  }
}

let current = read()

export function updateSettings(patch: Partial<Settings>): void {
  current = { ...current, ...patch }
  try {
    localStorage.setItem(KEY, JSON.stringify(current))
  } catch {
    // Not persisting is fine.
  }
  listeners.forEach((l) => l())
}

export function useSettings(): Settings {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => current,
  )
}
