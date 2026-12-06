import { translate, type MessageKey, type Params, type Translation } from './index'
import { useLang } from './I18nProvider'

/**
 * Review mode marks English shown in place of missing Burmese. Turn it on with `?review`
 * in the URL (remembered on this device) and off with `?review=0`.
 */
const REVIEW_KEY = 'bcc.review'
function readReviewMode(): boolean {
  try {
    const param = new URLSearchParams(window.location.search).get('review')
    if (param !== null) localStorage.setItem(REVIEW_KEY, param === '0' ? '' : '1')
    return localStorage.getItem(REVIEW_KEY) === '1'
  } catch {
    return false
  }
}
const REVIEW_MODE = typeof window !== 'undefined' && readReviewMode()

/** Renders a translation; in review mode, marks English standing in for missing Burmese. */
export function Rendered({ t }: { t: Translation }) {
  if (!t.missing || !REVIEW_MODE) return <span lang={t.lang}>{t.text}</span>
  return (
    <span
      lang={t.lang}
      title={translate('i18n.missingTranslation', 'my').text}
      className="underline decoration-amber-500 decoration-dotted underline-offset-4"
    >
      {t.text}
    </span>
  )
}

/** The only way components show UI text: by key, never hardcoded. */
export function T({ k, params }: { k: MessageKey; params?: Params }) {
  const { lang } = useLang()
  return <Rendered t={translate(k, lang, params)} />
}
