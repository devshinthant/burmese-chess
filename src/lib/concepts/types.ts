import type { TermId } from '../../i18n'

export const LEVELS = ['beginner', 'intermediate'] as const
export const CATEGORIES = ['rules', 'tactics', 'strategy', 'phases'] as const

export type Level = (typeof LEVELS)[number]
export type Category = (typeof CATEGORIES)[number]

/** Text written in the data files: English always, Burmese empty until translated. */
export interface LocalText {
  en: string
  my: string
  needsReview?: boolean
}

/** A node of the knowledge graph. Its id is also its glossary term, which gives its name. */
export interface Concept {
  id: TermId
  level: Level
  category: Category
  summary: LocalText
  /** Concepts to learn first. */
  prerequisites: TermId[]
  relatedLessons: string[]
  examples: { fen: string; note: LocalText }[]
}
