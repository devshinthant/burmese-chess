import type { ComponentType } from 'react'
import { Link } from 'react-router'
import type { MessageKey } from '../i18n'
import { T } from '../i18n/T'
import { ForkBoard } from '../components/ForkBoard'
import { AnalyseIcon, LessonsIcon, PlayIcon } from '../components/icons'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { StudyNext } from '../components/StudyNext'

const SECTIONS: {
  id: string
  title: MessageKey
  description: MessageKey
  /** Route once the section exists; until then a "coming in phase N" badge shows. */
  to?: string
  phase: number
  Icon: ComponentType<{ className?: string }>
}[] = [
  { id: 'analyse', title: 'home.analyse.title', description: 'home.analyse.description', to: '/analyse', phase: 1, Icon: AnalyseIcon },
  { id: 'play', title: 'home.play.title', description: 'home.play.description', to: '/play', phase: 3, Icon: PlayIcon },
  { id: 'lessons', title: 'home.lessons.title', description: 'home.lessons.description', to: '/lessons', phase: 4, Icon: LessonsIcon },
]

export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 sm:px-6 lg:px-8">
        {/* Phone: text then board. Desktop: side by side. */}
        <section className="grid items-center gap-8 py-6 md:grid-cols-[1.15fr_1fr] md:gap-12 md:py-12">
          <div>
            <h1 className="text-3xl font-bold text-ink md:text-4xl lg:text-5xl">
              <T k="app.tagline" />
            </h1>
            <p className="mt-4 max-w-prose text-lg text-ink-soft md:mt-6 md:text-xl">
              <T k="home.hero.subtitle" />
            </p>
            <Link
              to="/graph"
              className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-lacquer px-6 font-bold text-paper shadow-md transition-colors hover:bg-lacquer-deep md:mt-8"
            >
              <T k="home.graph.cta" />
              <span aria-hidden="true">→</span>
            </Link>
          </div>
          <ForkBoard className="mx-auto w-4/5 max-w-sm drop-shadow-[0_18px_30px_rgba(101,20,16,0.28)] md:w-full" />
        </section>

        <StudyNext />

        <section className="pb-12 md:pb-16">
          <h2 className="mb-4 flex items-center gap-3 text-xl font-bold text-ink md:mb-6 md:text-2xl">
            <span className="h-6 w-1.5 rounded-full bg-gold" aria-hidden="true" />
            <T k="home.features.heading" />
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SECTIONS.map(({ id, title, description, to, phase, Icon }) => {
              const body = (
                <>
                  <span className="grid size-12 place-items-center rounded-full bg-gold-soft/60 text-lacquer">
                    <Icon className="size-6" />
                  </span>
                  <h3 className="text-lg font-bold text-ink">
                    <T k={title} />
                  </h3>
                  <p className="text-base text-ink-soft">
                    <T k={description} />
                  </p>
                  {to ? (
                    <span className="mt-auto self-start font-bold text-lacquer" aria-hidden="true">
                      →
                    </span>
                  ) : (
                    <span className="mt-auto self-start rounded-full bg-paper-deep px-3 py-1 text-sm text-ink-soft ring-1 ring-gold-soft">
                      <T k="common.comingSoon" params={{ phase }} />
                    </span>
                  )}
                </>
              )
              const card = 'flex h-full flex-col gap-3 rounded-2xl border-t-4 border-lacquer bg-white/70 p-5 shadow-sm ring-1 ring-gold-soft md:p-6'
              return (
                <li key={id}>
                  {to ? (
                    <Link to={to} className={`${card} transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-lacquer`}>
                      {body}
                    </Link>
                  ) : (
                    <div className={card}>{body}</div>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
