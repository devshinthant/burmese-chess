import type { ComponentType } from 'react'
import { Link } from 'react-router'
import type { MessageKey } from '../i18n'
import { T } from '../i18n/T'
import { ForkBoard } from '../components/ForkBoard'
import { AnalyseIcon, LessonsIcon, PlayIcon } from '../components/icons'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { StudyNext } from '../components/StudyNext'
import { button } from '../components/ui/button'
import { CARD } from '../components/ui/card'

const SECTIONS: { id: string; title: MessageKey; description: MessageKey; to: string; Icon: ComponentType<{ className?: string }> }[] = [
  { id: 'analyse', title: 'home.analyse.title', description: 'home.analyse.description', to: '/analyse', Icon: AnalyseIcon },
  { id: 'play', title: 'home.play.title', description: 'home.play.description', to: '/play', Icon: PlayIcon },
  { id: 'lessons', title: 'home.lessons.title', description: 'home.lessons.description', to: '/lessons', Icon: LessonsIcon },
]

export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 sm:px-6 lg:px-8">
        {/* Phone: text then board. Desktop: side by side. */}
        <section className="grid items-center gap-10 pb-12 md:grid-cols-[1.2fr_1fr] md:gap-14 md:pt-6 md:pb-16">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl lg:text-5xl">
              <T k="app.tagline" />
            </h1>
            <p className="mt-4 max-w-prose text-lg text-muted-foreground">
              <T k="home.hero.subtitle" />
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/analyse" className={button({ size: 'lg' })}>
                <T k="home.analyse.title" />
              </Link>
              <Link to="/graph" className={button({ variant: 'outline', size: 'lg' })}>
                <T k="home.graph.cta" />
              </Link>
            </div>
          </div>
          <ForkBoard className="mx-auto w-4/5 max-w-sm md:w-full" />
        </section>

        <StudyNext />

        <section className="pb-16">
          <h2 className="mb-4 text-xl font-semibold tracking-tight text-foreground">
            <T k="home.features.heading" />
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SECTIONS.map(({ id, title, description, to, Icon }) => (
              <li key={id}>
                <Link to={to} className={`${CARD} group flex h-full flex-col gap-3 p-6 transition-colors hover:bg-muted/50`}>
                  <span className="grid size-10 place-items-center rounded-lg border border-border bg-background text-primary">
                    <Icon className="size-5" />
                  </span>
                  <h3 className="font-semibold text-foreground">
                    <T k={title} />
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    <T k={description} />
                  </p>
                  <span className="mt-auto text-sm font-medium text-primary" aria-hidden="true">
                    <span className="inline-block transition-transform group-hover:translate-x-0.5">→</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
