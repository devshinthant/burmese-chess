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
    <div className="min-h-dvh text-stone-100">
      {/* Phone: single column. Tablet and desktop: wider container, cards in a grid. */}
      <div className="mx-auto max-w-5xl px-4 pb-10 sm:px-6 lg:px-8">
        <header className="flex items-center justify-between gap-3 py-4 md:py-6">
          <h1 className="text-lg font-bold md:text-2xl">
            <T k="app.title" />
          </h1>
          <LanguageSwitch />
        </header>
        <p className="mb-6 text-stone-300 md:mb-10 md:text-lg">
          <T k="app.tagline" />
        </p>
        <ul className="grid gap-3 sm:grid-cols-2 md:gap-4 lg:grid-cols-3">
          {SECTIONS.map((s) => (
            <li key={s.id} className="flex flex-col gap-2 rounded-2xl bg-stone-900 p-4 ring-1 ring-stone-800 md:p-6">
              <h2 className="font-bold md:text-lg">
                <T k={s.title} />
              </h2>
              <p className="text-sm text-stone-400 md:text-base">
                <T k={s.description} />
              </p>
              <span className="mt-auto self-start rounded-full bg-stone-800 px-2 py-0.5 text-xs text-stone-400">
                <T k="common.comingSoon" params={{ phase: s.phase }} />
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
