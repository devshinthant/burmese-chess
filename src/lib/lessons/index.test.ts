import { expect, it } from 'vitest'
import type { Progress } from '../progress'
import { isUnlocked, LESSONS } from '.'

const progress = (done: string[]): Progress => ({ mistakes: {}, countedGames: [], lessons: Object.fromEntries(done.map((id) => [id, 1])) })

it('opens the first lesson, and each next lesson once the one before is done', () => {
  const [first, second, third] = LESSONS
  expect(isUnlocked(first!.id, progress([]))).toBe(true)
  expect(isUnlocked(second!.id, progress([]))).toBe(false)
  expect(isUnlocked(second!.id, progress([first!.id]))).toBe(true)
  expect(isUnlocked(third!.id, progress([first!.id]))).toBe(false)
})

it('keeps a completed lesson open', () => {
  const third = LESSONS[2]!
  expect(isUnlocked(third.id, progress([third.id]))).toBe(true)
})
