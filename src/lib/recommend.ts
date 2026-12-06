import type { Lesson } from './lessons/types'
import type { Progress } from './progress'

/** A concept needs work once it has come up in this many mistakes. */
export const WEAKNESS_THRESHOLD = 2
const MAX_WEAKNESSES = 2

export type Recommendation =
  | { kind: 'weakness'; conceptId: string; count: number; lesson: Lesson | null }
  | { kind: 'next-lesson'; lesson: Lesson }

/**
 * What to study next: the concepts the learner keeps getting wrong (with a lesson for each, if one
 * exists), then the next open lesson of the course.
 */
export function recommend(progress: Progress, lessons: Lesson[], isUnlocked: (id: string) => boolean): Recommendation[] {
  const done = (l: Lesson) => !!progress.lessons[l.id]
  const weaknesses: Recommendation[] = Object.entries(progress.mistakes)
    .filter(([, count]) => count >= WEAKNESS_THRESHOLD)
    .sort(([a, x], [b, y]) => y - x || a.localeCompare(b))
    .slice(0, MAX_WEAKNESSES)
    .map(([conceptId, count]) => {
      const related = lessons.filter((l) => l.conceptId === conceptId)
      return { kind: 'weakness', conceptId, count, lesson: related.find((l) => !done(l)) ?? related[0] ?? null }
    })

  const suggested = new Set(weaknesses.flatMap((w) => (w.kind === 'weakness' && w.lesson ? [w.lesson.id] : [])))
  const next = lessons.find((l) => !done(l) && isUnlocked(l.id) && !suggested.has(l.id))
  return next ? [...weaknesses, { kind: 'next-lesson', lesson: next }] : weaknesses
}

/** Short stable key for a game, so it is only counted once. */
export function gameKey(moves: string[]): string {
  let h = 5381
  for (const ch of moves.join(' ')) h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0
  return `${moves.length}:${h.toString(36)}`
}

export type ConceptMark = 'learned' | 'weak'

/**
 * Progress shown on the graph: "weak" once a concept keeps coming up in mistakes, else "learned"
 * once every lesson for it is done.
 */
export function conceptMarks(progress: Progress, concepts: { id: string; relatedLessons: string[] }[]): Map<string, ConceptMark> {
  const marks = new Map<string, ConceptMark>()
  for (const c of concepts) {
    if ((progress.mistakes[c.id] ?? 0) >= WEAKNESS_THRESHOLD) marks.set(c.id, 'weak')
    else if (c.relatedLessons.length > 0 && c.relatedLessons.every((l) => progress.lessons[l])) marks.set(c.id, 'learned')
  }
  return marks
}
