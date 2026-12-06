import type { ComponentType } from 'react'
import type { MessageKey } from './i18n'
import { T } from './i18n/T'
import { ForkBoard } from './components/ForkBoard'
import { AnalyseIcon, LessonsIcon, PlayIcon } from './components/icons'
import { LanguageSwitch } from './components/LanguageSwitch'
import { Logo } from './components/Logo'

const SECTIONS: {
  id: string
  title: MessageKey
  description: MessageKey
  phase: number
  Icon: ComponentType<{ className?: string }>
}[] = [
  { id: 'analyse', title: 'home.analyse.title', description: 'home.analyse.description', phase: 1, Icon: AnalyseIcon },
  { id: 'play', title: 'home.play.title', description: 'home.play.description', phase: 3, Icon: PlayIcon },
  { id: 'lessons', title: 'home.lessons.title', description: 'home.lessons.description', phase: 4, Icon: LessonsIcon },
]

export default function App() {
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="acheik h-2.5" aria-hidden="true" />

      <div className="mx-auto w-full max-w-5xl flex-1 px-4 sm:px-6 lg:px-8">
        <header className="flex items-center justify-between gap-3 py-4 md:py-6">
          <div className="flex min-w-0 items-center gap-3">
            <Logo className="size-10 shrink-0 md:size-12" />
            <span className="text-base font-bold text-lacquer md:text-lg">
              <T k="app.title" />
            </span>
          </div>
          <LanguageSwitch />
        </header>

        {/* Phone: text then board. Desktop: side by side. */}
        <section className="grid items-center gap-8 py-6 md:grid-cols-[1.15fr_1fr] md:gap-12 md:py-12">
          <div>
            <h1 className="text-3xl font-bold text-ink md:text-4xl lg:text-5xl">
              <T k="app.tagline" />
            </h1>
            <p className="mt-4 max-w-prose text-lg text-ink-soft md:mt-6 md:text-xl">
              <T k="home.hero.subtitle" />
            </p>
          </div>
          <ForkBoard className="mx-auto w-4/5 max-w-sm drop-shadow-[0_18px_30px_rgba(101,20,16,0.28)] md:w-full" />
        </section>

        <section className="pb-12 md:pb-16">
          <h2 className="mb-4 flex items-center gap-3 text-xl font-bold text-ink md:mb-6 md:text-2xl">
            <span className="h-6 w-1.5 rounded-full bg-gold" aria-hidden="true" />
            <T k="home.features.heading" />
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SECTIONS.map(({ id, title, description, phase, Icon }) => (
              <li
                key={id}
                className="flex flex-col gap-3 rounded-2xl border-t-4 border-lacquer bg-white/70 p-5 shadow-sm ring-1 ring-gold-soft md:p-6"
              >
                <span className="grid size-12 place-items-center rounded-full bg-gold-soft/60 text-lacquer">
                  <Icon className="size-6" />
                </span>
                <h3 className="text-lg font-bold text-ink">
                  <T k={title} />
                </h3>
                <p className="text-base text-ink-soft">
                  <T k={description} />
                </p>
                <span className="mt-auto self-start rounded-full bg-paper-deep px-3 py-1 text-sm text-ink-soft ring-1 ring-gold-soft">
                  <T k="common.comingSoon" params={{ phase }} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <footer className="border-t border-gold-soft bg-paper-deep/60">
        <p className="mx-auto max-w-5xl px-4 py-5 text-sm text-ink-soft sm:px-6 lg:px-8">
          <T k="footer.reviewNote" />
        </p>
      </footer>
    </div>
  )
}
