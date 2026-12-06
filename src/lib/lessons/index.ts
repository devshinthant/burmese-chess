import type { Progress } from '../progress'
import type { Lesson } from './types'

export * from './types'

const modules = import.meta.glob<Lesson>('../../data/lessons/*.json', { eager: true, import: 'default' })

/** In course order: a lesson comes after the lessons that unlock it. */
export const LESSONS: Lesson[] = courseOrder(Object.values(modules))

export const LESSON_BY_ID = new Map(LESSONS.map((l) => [l.id, l]))

/** Lessons that list `id` in `next`. */
export const unlockedBy = (id: string): Lesson[] => LESSONS.filter((l) => l.next.includes(id))

/** A lesson is open once done, if nothing unlocks it (a starting lesson), or if a lesson that unlocks it is done. */
export function isUnlocked(id: string, progress: Progress): boolean {
  if (progress.lessons[id]) return true
  const parents = unlockedBy(id)
  return parents.length === 0 || parents.some((p) => progress.lessons[p.id])
}

function courseOrder(lessons: Lesson[]): Lesson[] {
  const byId = new Map(lessons.map((l) => [l.id, l]))
  const hasParent = new Set(lessons.flatMap((l) => l.next))
  const ordered: Lesson[] = []
  const seen = new Set<string>()
  const visit = (l: Lesson) => {
    if (seen.has(l.id)) return
    seen.add(l.id)
    ordered.push(l)
    for (const n of l.next) {
      const child = byId.get(n)
      if (child) visit(child)
    }
  }
  const byIdOrder = [...lessons].sort((a, b) => a.id.localeCompare(b.id))
  byIdOrder.filter((l) => !hasParent.has(l.id)).forEach(visit)
  byIdOrder.forEach(visit) // anything unreachable (the validator reports it) still shows
  return ordered
}
