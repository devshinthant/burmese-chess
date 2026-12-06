import { describe, expect, it } from 'vitest'
import { validateConceptGraph } from './conceptGraph'
import { validateGlossary, validateMessages } from './i18n'

describe('validateMessages', () => {
  it('accepts matching files, including empty Burmese text', () => {
    const en = { a: 'Hello {name}', b: 'Bye' }
    const my = { a: { text: 'မင်္ဂလာပါ {name}', needsReview: true }, b: { text: '' } }
    expect(validateMessages(en, my)).toEqual([])
  })

  it('reports keys missing on either side', () => {
    expect(validateMessages({ a: 'A' }, { b: { text: '' } })).toEqual([
      'my.json: missing key "a" (add it with empty text)',
      'my.json: key "b" does not exist in en.json',
    ])
  })

  it('reports mismatched placeholders', () => {
    const errors = validateMessages({ a: 'Move {piece}' }, { a: { text: '{square}' } })
    expect(errors).toEqual(['my.json "a": placeholders differ from English (piece)'])
  })

  it('reports a malformed Burmese entry', () => {
    expect(validateMessages({ a: 'A' }, { a: 'plain string' })).toHaveLength(1)
  })
})

describe('validateGlossary', () => {
  it('accepts well-formed terms', () => {
    expect(validateGlossary({ 'back-rank-mate': { en: 'Back-rank mate', my: '' } })).toEqual([])
  })

  it('reports bad ids and missing English', () => {
    expect(validateGlossary({ BackRank: { en: 'x', my: '' }, fork: { en: '', my: '' } })).toEqual([
      'glossary.json "BackRank": id must be kebab-case',
      'glossary.json "fork": "en" must be a non-empty string',
    ])
  })
})

describe('validateConceptGraph', () => {
  const lessons = new Set(['lesson-fork-01'])

  it('accepts a valid graph', () => {
    const concepts = [
      { id: 'piece-moves', prerequisites: [] },
      { id: 'capture', prerequisites: ['piece-moves'] },
      { id: 'fork', prerequisites: ['piece-moves', 'capture'], relatedLessons: ['lesson-fork-01'] },
    ]
    expect(validateConceptGraph(concepts, lessons)).toEqual([])
  })

  it('reports duplicates and unknown references', () => {
    const concepts = [
      { id: 'fork', prerequisites: ['capture'], relatedLessons: ['lesson-x'] },
      { id: 'fork', prerequisites: [] },
    ]
    expect(validateConceptGraph(concepts, lessons)).toEqual([
      'concept "fork": duplicate id',
      'concept "fork": unknown prerequisite "capture"',
      'concept "fork": unknown lesson "lesson-x"',
    ])
  })

  it('reports each cycle once', () => {
    const concepts = [
      { id: 'a', prerequisites: ['b'] },
      { id: 'b', prerequisites: ['c'] },
      { id: 'c', prerequisites: ['a'] },
      { id: 'd', prerequisites: ['a'] },
    ]
    expect(validateConceptGraph(concepts, lessons)).toEqual(['prerequisite cycle: a → b → c → a'])
  })

  it('reports a self-prerequisite', () => {
    expect(validateConceptGraph([{ id: 'a', prerequisites: ['a'] }], lessons)).toEqual([
      'prerequisite cycle: a → a',
    ])
  })
})
