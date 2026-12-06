import { LANGS, translate } from '../i18n'
import { useLang } from '../i18n/I18nProvider'
import { Rendered } from '../i18n/T'

/** Segmented control, like shadcn tabs. */
export function LanguageSwitch() {
  const { lang, setLang } = useLang()
  return (
    <div role="group" aria-label={translate('lang.label', lang).text} className="inline-flex h-10 items-center rounded-lg bg-muted p-1">
      {LANGS.map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => setLang(code)}
          aria-pressed={lang === code}
          className={`h-8 rounded-md px-3 text-sm font-medium transition-colors ${
            lang === code ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          {/* Each language is named in itself, whatever the current UI language. */}
          <Rendered t={translate('lang.autonym', code)} />
        </button>
      ))}
    </div>
  )
}
