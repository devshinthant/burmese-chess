import type { Lang, Translation } from '../../i18n'
import type { Concept, LocalText } from './types'

export * from './types'

const modules = import.meta.glob<Concept>('../../data/concepts/*.json', { eager: true, import: 'default' })

export const CONCEPTS: Concept[] = Object.values(modules).sort((a, b) => a.id.localeCompare(b.id))

export const CONCEPT_BY_ID = new Map(CONCEPTS.map((c) => [c.id as string, c]))

/** Concepts that list `id` as a prerequisite. */
export function dependentsOf(id: string): Concept[] {
  return CONCEPTS.filter((c) => (c.prerequisites as string[]).includes(id))
}

export function localText(text: LocalText, lang: Lang): Translation {
  if (lang === 'my' && text.my) return { text: text.my, lang: 'my', missing: false }
  return { text: text.en, lang: 'en', missing: lang === 'my' }
}
