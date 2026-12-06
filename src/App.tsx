import { LANGS, translate, type MessageKey } from './i18n'
import { useLang } from './i18n/I18nProvider'
import { Rendered, T } from './i18n/T'

const SECTIONS: { id: string; title: MessageKey; description: MessageKey; phase: number }[] = [
  { id: 'analyse', title: 'home.analyse.title', description: 'home.analyse.description', phase: 1 },
  { id: 'play', title: 'home.play.title', description: 'home.play.description', phase: 3 },
  { id: 'lessons', title: 'home.lessons.title', description: 'home.lessons.description', phase: 4 },
]

function LanguageSwitch() {
  const { lang, setLang } = useLang()
  return (
    <div role="group" aria-label={translate('lang.label', lang).text} className="flex rounded-full bg-stone-800 p-1 text-sm">
      {LANGS.map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => setLang(code)}
          aria-pressed={lang === code}
          className={`rounded-full px-3 py-1 ${lang === code ? 'bg-amber-400 text-stone-900' : 'text-stone-300'}`}
        >
          {/* Each language is named in itself, whatever the current UI language. */}
          <Rendered t={translate('lang.autonym', code)} />
        </button>
      ))}
    </div>
  )
}

export default function App() {
  return (
    <div className="mx-auto min-h-dvh max-w-md bg-stone-950 px-4 pb-10 text-stone-100">
      <header className="flex items-center justify-between gap-3 py-4">
        <h1 className="text-lg font-bold">
          <T k="app.title" />
        </h1>
        <LanguageSwitch />
      </header>
      <p className="mb-6 text-stone-300">
        <T k="app.tagline" />
      </p>
      <ul className="space-y-3">
        {SECTIONS.map((s) => (
          <li key={s.id} className="rounded-2xl bg-stone-900 p-4 ring-1 ring-stone-800">
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-bold">
                <T k={s.title} />
              </h2>
              <span className="shrink-0 rounded-full bg-stone-800 px-2 py-0.5 text-xs text-stone-400">
                <T k="common.comingSoon" params={{ phase: s.phase }} />
              </span>
            </div>
            <p className="mt-1 text-sm text-stone-400">
              <T k={s.description} />
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}
