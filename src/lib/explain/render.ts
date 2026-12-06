import { term, translate, type Lang, type Translation } from '../../i18n'
import type { Message, Param } from './explain'

function resolve(p: Param, lang: Lang): string | number {
  return typeof p === 'object' ? term(p.term, lang).text : p
}

/** Turns a message into text in the chosen language (English if the Burmese is missing). */
export function renderMessage(m: Message, lang: Lang): Translation {
  const params = Object.fromEntries(Object.entries(m.params ?? {}).map(([k, v]) => [k, resolve(v, lang)]))
  return translate(m.key, lang, params)
}
