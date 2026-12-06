import { useSyncExternalStore } from 'react'

/** The learner's progress, kept on this device only (localStorage). */
export interface Progress {
  /** How often each concept appeared in the learner's mistakes. */
  mistakes: Record<string, number>
  /** Games already counted, so re-opening an analysis doesn't count it twice. */
  countedGames: string[]
  /** Lesson id → time it was first completed (ms). */
  lessons: Record<string, number>
}

const KEY = 'bcc.progress'
const EMPTY: Progress = { mistakes: {}, countedGames: [], lessons: {} }
const MAX_COUNTED_GAMES = 200
const listeners = new Set<() => void>()

function read(): Progress {
  try {
    return { ...EMPTY, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Progress>) }
  } catch {
    return EMPTY
  }
}

let current = read()

function save(next: Progress): void {
  current = next
  try {
    localStorage.setItem(KEY, JSON.stringify(current))
  } catch {
    // Not persisting is fine.
  }
  listeners.forEach((l) => l())
}

function addMistakes(mistakes: Record<string, number>, conceptIds: readonly string[]): Record<string, number> {
  const next = { ...mistakes }
  for (const id of conceptIds) next[id] = (next[id] ?? 0) + 1
  return next
}

export function recordMistake(conceptId: string): void {
  save({ ...current, mistakes: addMistakes(current.mistakes, [conceptId]) })
}

/** Count the concepts behind a game's mistakes, once per game. */
export function recordGameMistakes(gameKey: string, conceptIds: readonly string[]): void {
  if (current.countedGames.includes(gameKey)) return
  save({
    ...current,
    mistakes: addMistakes(current.mistakes, conceptIds),
    countedGames: [...current.countedGames, gameKey].slice(-MAX_COUNTED_GAMES),
  })
}

export function completeLesson(lessonId: string): void {
  if (current.lessons[lessonId]) return
  save({ ...current, lessons: { ...current.lessons, [lessonId]: Date.now() } })
}

export function resetProgress(): void {
  save(EMPTY)
}

export function useProgress(): Progress {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => current,
  )
}
