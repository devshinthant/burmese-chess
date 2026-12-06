/** Eight levels from "just learned the moves" to strong club player. */
export const LEVELS = [
  { skill: 0, depth: 1 },
  { skill: 2, depth: 2 },
  { skill: 4, depth: 3 },
  { skill: 7, depth: 5 },
  { skill: 10, depth: 7 },
  { skill: 13, depth: 9 },
  { skill: 16, depth: 11 },
  { skill: 20, depth: 13 },
] as const

export type Level = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8

export const engineSettings = (level: Level) => LEVELS[level - 1]!
