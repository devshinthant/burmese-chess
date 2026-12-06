import enMessages from './en.json'
import myMessages from './my.json'
import glossaryData from './glossary.json'

export type Lang = 'my' | 'en'
export const LANGS: readonly Lang[] = ['my', 'en']
export const DEFAULT_LANG: Lang = 'my'

/** A Burmese value. Empty `text` means "not translated yet"; `needsReview` marks machine-written text. */
export interface MyEntry {
  text: string
  needsReview?: boolean
}

export interface GlossaryEntry {
  en: string
  my: string
  needsReview?: boolean
}

export type MessageKey = keyof typeof enMessages
export type TermId = keyof typeof glossaryData
export type Params = Record<string, string | number>

export const en: Record<MessageKey, string> = enMessages
export const my: Record<string, MyEntry> = myMessages
export const glossary: Record<TermId, GlossaryEntry> = glossaryData

export interface Translation {
  text: string
  /** The language `text` is actually in (differs from the requested one on fallback). */
  lang: Lang
  /** True when Burmese was requested but is missing, so English is shown. */
  missing: boolean
}

function resolve(enText: string, myText: string | undefined, lang: Lang): Translation {
  if (lang === 'my' && myText) return { text: myText, lang: 'my', missing: false }
  return { text: enText, lang: 'en', missing: lang === 'my' }
}

export function interpolate(text: string, params?: Params): string {
  if (!params) return text
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  )
}

export function translate(key: MessageKey, lang: Lang, params?: Params): Translation {
  const t = resolve(en[key], my[key]?.text, lang)
  return { ...t, text: interpolate(t.text, params) }
}

/** A chess term from the glossary — the single source of truth for terminology. */
export function term(id: TermId, lang: Lang): Translation {
  const entry = glossary[id]
  return resolve(entry.en, entry.my, lang)
}
