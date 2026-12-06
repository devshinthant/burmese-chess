import { expect, it } from 'vitest'
import enMessages from '../i18n/en.json'
import myMessages from '../i18n/my.json'
import glossaryData from '../i18n/glossary.json'
import { validateConceptGraph, type ConceptLinks } from '../lib/validate/conceptGraph'
import { validateGlossary, validateMessages } from '../lib/validate/i18n'
import { validateConceptContent } from '../lib/validate/concepts'
import { buildReviewDoc } from '../lib/review/needsReview'

// Build-time checks on the real content. `pnpm build` runs these first and stops on failure.

it('i18n messages are complete and consistent', () => {
  expect(validateMessages(enMessages, myMessages)).toEqual([])
})

it('glossary is well formed', () => {
  expect(validateGlossary(glossaryData)).toEqual([])
})

const concepts = Object.values(import.meta.glob<ConceptLinks>('./concepts/*.json', { eager: true, import: 'default' }))

it('concept files are well formed and named by glossary terms', () => {
  const content = concepts as unknown as Record<string, unknown>[]
  expect(validateConceptContent(content, new Set(Object.keys(glossaryData)))).toEqual([])
})

it('concept graph is valid', () => {
  const lessons = Object.values(import.meta.glob<{ id: string }>('./lessons/*.json', { eager: true, import: 'default' }))
  expect(validateConceptGraph(concepts, new Set(lessons.map((l) => l.id)))).toEqual([])
})

it('NEEDS_REVIEW.md is up to date (run `pnpm review:update` if this fails)', async () => {
  await expect(buildReviewDoc()).toMatchFileSnapshot('../../NEEDS_REVIEW.md')
})
