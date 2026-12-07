import { afterEach, describe, expect, it } from 'vitest'
import { glossary, interpolate, my, term, translate } from './index'

// Every string is translated now, so blank one temporarily to exercise the English fallback.
const restore: (() => void)[] = []
afterEach(() => restore.splice(0).forEach((undo) => undo()))
function blank<T extends object, K extends keyof T>(obj: T, key: K, field: keyof T[K]) {
  const saved = obj[key]
  obj[key] = { ...saved, [field]: '' }
  restore.push(() => (obj[key] = saved))
}

describe('translate', () => {
  it('returns Burmese when present', () => {
    expect(translate('app.title', 'my')).toMatchObject({ lang: 'my', missing: false })
  })

  it('falls back to English and flags it when Burmese is empty', () => {
    blank(my, 'home.play.title', 'text')
    expect(translate('home.play.title', 'my')).toEqual({ text: 'Play the AI', lang: 'en', missing: true })
  })

  it('never flags English as missing', () => {
    expect(translate('home.play.title', 'en')).toEqual({ text: 'Play the AI', lang: 'en', missing: false })
  })

  it('fills placeholders', () => {
    expect(translate('common.comingSoon', 'en', { phase: 3 }).text).toBe('Coming in phase 3')
  })
})

describe('interpolate', () => {
  it('leaves unknown placeholders untouched', () => {
    expect(interpolate('{a} and {b}', { a: 'x' })).toBe('x and {b}')
  })
})

describe('term', () => {
  it('falls back to English for untranslated terms', () => {
    blank(glossary, 'fork', 'my')
    expect(term('fork', 'my')).toEqual({ text: 'Fork', lang: 'en', missing: true })
  })
})
