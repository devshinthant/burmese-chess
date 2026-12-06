import { translate, type MessageKey, type Params, type Translation } from './index'
import { useLang } from './I18nProvider'

/** Renders a translation, marking English shown in place of missing Burmese. */
export function Rendered({ t }: { t: Translation }) {
  if (!t.missing) return <span lang={t.lang}>{t.text}</span>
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
