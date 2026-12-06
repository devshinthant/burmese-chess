import { CATEGORIES, LEVELS } from '../concepts/types'

function isText(v: unknown): v is { en: string; my: string } {
  return typeof v === 'object' && v !== null && typeof (v as { en: unknown }).en === 'string' && typeof (v as { my: unknown }).my === 'string'
}

/** Field-level checks on concept files. Links between concepts are checked by validateConceptGraph. */
export function validateConceptContent(concepts: Record<string, unknown>[], glossaryIds: ReadonlySet<string>): string[] {
  const errors: string[] = []
  for (const c of concepts) {
    const where = `concept "${String(c.id)}"`
    if (typeof c.id !== 'string' || !glossaryIds.has(c.id)) errors.push(`${where}: id must be a glossary term (it supplies the name)`)
    if (!LEVELS.includes(c.level as never)) errors.push(`${where}: level must be one of ${LEVELS.join(', ')}`)
    if (!CATEGORIES.includes(c.category as never)) errors.push(`${where}: category must be one of ${CATEGORIES.join(', ')}`)
    if (!isText(c.summary) || !c.summary.en) errors.push(`${where}: summary needs { en, my } with English text`)
    if (!Array.isArray(c.prerequisites)) errors.push(`${where}: prerequisites must be an array`)
    if (!Array.isArray(c.relatedLessons)) errors.push(`${where}: relatedLessons must be an array`)
    if (!Array.isArray(c.examples)) errors.push(`${where}: examples must be an array`)
  }
  return errors
}
