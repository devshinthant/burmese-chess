import { LANGS, translate } from '../i18n'
import { useLang } from '../i18n/I18nProvider'
import { Rendered } from '../i18n/T'

export function LanguageSwitch() {
  const { lang, setLang } = useLang()
  return (
    <div
      role="group"
      aria-label={translate('lang.label', lang).text}
      className="flex rounded-full bg-paper-deep p-1 ring-1 ring-gold-soft"
    >
      {LANGS.map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => setLang(code)}
          aria-pressed={lang === code}
          className={`min-h-10 rounded-full px-4 text-sm transition-colors ${
            lang === code ? 'bg-lacquer text-paper shadow-sm' : 'text-ink-soft hover:text-ink'
          }`}
        >
          {/* Each language is named in itself, whatever the current UI language. */}
          <Rendered t={translate('lang.autonym', code)} />
        </button>
      ))}
    </div>
  )
}
