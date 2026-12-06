import { expect, it } from 'vitest'
import enMessages from '../i18n/en.json'
import myMessages from '../i18n/my.json'
import glossaryData from '../i18n/glossary.json'
import { validateConceptGraph, type ConceptLinks } from '../lib/validate/conceptGraph'
import { validateGlossary, validateMessages } from '../lib/validate/i18n'
import { validateConceptContent } from '../lib/validate/concepts'
import { buildReviewDoc } from '../lib/review/needsReview'
import { validateLessons } from '../lib/validate/lessons'
import type { Lesson } from '../lib/lessons/types'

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

const lessons = Object.values(import.meta.glob<Lesson>('./lessons/*.json', { eager: true, import: 'default' }))

it('lessons are well formed and every scripted solution wins', () => {
  expect(validateLessons(lessons, concepts as { id: string; relatedLessons: string[] }[])).toEqual([])
})

it('concept graph is valid', () => {
  expect(validateConceptGraph(concepts, new Set(lessons.map((l) => l.id)))).toEqual([])
})

it('NEEDS_REVIEW.md is up to date (run `pnpm review:update` if this fails)', async () => {
  await expect(buildReviewDoc()).toMatchFileSnapshot('../../NEEDS_REVIEW.md')
})
