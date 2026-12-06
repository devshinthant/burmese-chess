const PLACEHOLDER = /\{(\w+)\}/g
const TERM_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/

function placeholders(text: string): string[] {
  return [...text.matchAll(PLACEHOLDER)].map((m) => m[1]!).sort()
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Checks a Burmese value of shape `{ text, needsReview? }`. */
function checkMyValue(where: string, value: unknown, enText: string | undefined, textField: string): string[] {
  if (!isObject(value) || typeof value[textField] !== 'string') {
    return [`${where}: Burmese value must be a string field "${textField}"`]
  }
  const errors: string[] = []
  const text = value[textField] as string
  if (value.needsReview !== undefined && typeof value.needsReview !== 'boolean') {
    errors.push(`${where}: needsReview must be a boolean`)
  }
  if (text && enText !== undefined && placeholders(text).join() !== placeholders(enText).join()) {
    errors.push(`${where}: placeholders differ from English (${placeholders(enText).join(', ') || 'none'})`)
  }
  return errors
}

/** Every English key needs a Burmese entry (possibly empty) and vice versa, with matching placeholders. */
export function validateMessages(en: Record<string, unknown>, my: Record<string, unknown>): string[] {
  const errors: string[] = []
  for (const [key, text] of Object.entries(en)) {
    if (typeof text !== 'string' || !text) errors.push(`en.json "${key}": must be a non-empty string`)
    if (!(key in my)) errors.push(`my.json: missing key "${key}" (add it with empty text)`)
  }
  for (const [key, value] of Object.entries(my)) {
    if (!(key in en)) {
      errors.push(`my.json: key "${key}" does not exist in en.json`)
      continue
    }
    errors.push(...checkMyValue(`my.json "${key}"`, value, en[key] as string, 'text'))
  }
  return errors
}

export function validateGlossary(glossary: Record<string, unknown>): string[] {
  const errors: string[] = []
  for (const [id, entry] of Object.entries(glossary)) {
    const where = `glossary.json "${id}"`
    if (!TERM_ID.test(id)) errors.push(`${where}: id must be kebab-case`)
    if (!isObject(entry) || typeof entry.en !== 'string' || !entry.en) {
      errors.push(`${where}: "en" must be a non-empty string`)
      continue
    }
    errors.push(...checkMyValue(where, entry, undefined, 'my'))
  }
  return errors
}
