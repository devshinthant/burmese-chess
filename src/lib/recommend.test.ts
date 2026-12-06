import { describe, expect, it } from 'vitest'
import type { Lesson } from './lessons/types'
import type { Progress } from './progress'
import { conceptMarks, gameKey, recommend } from './recommend'

const lesson = (id: string, conceptId: string): Lesson =>
  ({ id, conceptId, next: [] }) as unknown as Lesson // only id, conceptId and next matter here

const LESSONS = [lesson('a', 'capture'), lesson('b', 'fork'), lesson('c', 'pin'), lesson('d', 'fork')]
const progress = (mistakes: Record<string, number>, done: string[] = []): Progress => ({
  mistakes,
  countedGames: [],
  lessons: Object.fromEntries(done.map((id) => [id, 1])),
})
const all = () => true

describe('recommend', () => {
  it('suggests the next open lesson when there are no repeated mistakes', () => {
    expect(recommend(progress({ fork: 1 }), LESSONS, all)).toEqual([{ kind: 'next-lesson', lesson: LESSONS[0] }])
  })

  it('puts the most frequent weaknesses first, each with an unfinished lesson', () => {
    const r = recommend(progress({ pin: 2, fork: 5, capture: 1 }, ['b']), LESSONS, all)
    expect(r.map((x) => (x.kind === 'weakness' ? [x.conceptId, x.count, x.lesson?.id] : ['next', x.lesson.id]))).toEqual([
      ['fork', 5, 'd'],
      ['pin', 2, 'c'],
      ['next', 'a'],
    ])
  })

  it('offers a weakness without a lesson, and skips locked lessons', () => {
    const r = recommend(progress({ outpost: 3 }), LESSONS, (id) => id !== 'a')
    expect(r).toEqual([
      { kind: 'weakness', conceptId: 'outpost', count: 3, lesson: null },
      { kind: 'next-lesson', lesson: LESSONS[1] },
    ])
  })

  it('suggests nothing more once every lesson is done', () => {
    expect(recommend(progress({}, ['a', 'b', 'c', 'd']), LESSONS, all)).toEqual([])
  })
})

it('gameKey is stable and distinguishes games', () => {
  expect(gameKey(['e2e4', 'e7e5'])).toBe(gameKey(['e2e4', 'e7e5']))
  expect(gameKey(['e2e4', 'e7e5'])).not.toBe(gameKey(['d2d4', 'd7d5']))
})

describe('conceptMarks', () => {
  const concepts = [
    { id: 'fork', relatedLessons: ['b', 'd'] },
    { id: 'pin', relatedLessons: ['c'] },
    { id: 'outpost', relatedLessons: [] },
  ]
  it('marks concepts learned when all their lessons are done, weak when mistakes repeat', () => {
    const marks = conceptMarks(progress({ pin: 3, outpost: 1 }, ['b', 'c']), concepts)
    expect(Object.fromEntries(marks)).toEqual({ pin: 'weak' })
    expect(Object.fromEntries(conceptMarks(progress({}, ['b', 'd']), concepts))).toEqual({ fork: 'learned' })
  })
})
