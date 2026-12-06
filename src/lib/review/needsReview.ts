import { en, glossary, my } from '../../i18n'
import { CONCEPTS } from '../concepts'
import { LESSONS } from '../lessons'
import type { LocalText } from '../concepts'

interface Row {
  key: string
  en: string
  my: string
}

function table(rows: Row[], keyLabel: string): string {
  if (rows.length === 0) return '_None._\n'
  const cell = (s: string) => s.replace(/\|/g, '\\|')
  const lines = rows.map((r) => `| \`${r.key}\` | ${cell(r.en)} | ${cell(r.my)} |`)
  return [`| ${keyLabel} | English | Burmese |`, '| --- | --- | --- |', ...lines].join('\n') + '\n'
}

/**
 * Builds NEEDS_REVIEW.md from the data files, so the list can never drift from them.
 * Burmese that is missing, or machine-written (`needsReview: true`), is listed.
 */
export function buildReviewDoc(): string {
  const messages = Object.entries(en).map(([key, enText]) => ({ key, en: enText, ...my[key]! }))
  const terms = Object.entries(glossary).map(([key, e]) => ({ key, en: e.en, text: e.my, needsReview: e.needsReview }))

  const summaries = CONCEPTS.map((c) => ({ key: c.id, en: c.summary.en, text: c.summary.my, needsReview: c.summary.needsReview }))

  const lessonTexts = LESSONS.flatMap((l) => {
    const fields: [string, LocalText][] = [
      ['title', l.title],
      ['instructions', l.instructions],
      ...l.hints.map((h, i): [string, LocalText] => [`hint${i + 1}`, h]),
      ['onGoodMove', l.feedback.onGoodMove],
      ['onWrongMove', l.feedback.onWrongMove],
    ]
    return fields.map(([field, t]) => ({ key: `${l.id}.${field}`, en: t.en, text: t.my, needsReview: t.needsReview }))
  })

  const section = (title: string, items: { key: string; en: string; text: string; needsReview?: boolean }[], keyLabel: string) => {
    const missing = items.filter((i) => !i.text).map((i) => ({ key: i.key, en: i.en, my: '' }))
    const drafted = items.filter((i) => i.text && i.needsReview).map((i) => ({ key: i.key, en: i.en, my: i.text }))
    return [
      `## ${title}`,
      '',
      `### Draft Burmese to check (${drafted.length})`,
      '',
      table(drafted, keyLabel),
      `### Missing Burmese (${missing.length})`,
      '',
      table(missing, keyLabel),
    ].join('\n')
  }

  return [
    '# Burmese text needing native-speaker review',
    '',
    '<!-- Generated from src/i18n and src/data by `pnpm review:update`. Do not edit by hand. -->',
    '',
    'To approve a draft, edit it in `src/i18n/my.json` (or `glossary.json`), remove `"needsReview": true`, then run `pnpm review:update`.',
    '',
    section('Chess terms (glossary.json)', terms, 'Term'),
    section('Interface text (my.json)', messages, 'Key'),
    section('Concept summaries (src/data/concepts)', summaries, 'Concept'),
    section('Lessons (src/data/lessons)', lessonTexts, 'Lesson text'),
  ].join('\n')
}
