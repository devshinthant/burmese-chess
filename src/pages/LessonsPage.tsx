import { Link } from 'react-router'
import { term } from '../i18n'
import { useLang } from '../i18n/I18nProvider'
import { Rendered, T } from '../i18n/T'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { localText } from '../lib/concepts'
import { isUnlocked, LESSONS } from '../lib/lessons'
import { useProgress } from '../lib/progress'

export default function LessonsPage() {
  const { lang } = useLang()
  const progress = useProgress()
  const done = LESSONS.filter((l) => progress.lessons[l.id]).length

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-12 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-bold text-ink md:text-3xl">
          <T k="lessons.title" />
        </h1>
        <p className="mt-2 max-w-prose text-ink-soft">
          <T k="lessons.subtitle" />
        </p>
        <div className="mt-4 flex items-center gap-3" aria-hidden="true">
          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-paper-deep ring-1 ring-gold-soft">
            <div className="h-full rounded-full bg-jade transition-all" style={{ width: `${(done / LESSONS.length) * 100}%` }} />
          </div>
        </div>
        <p className="mt-1 text-sm text-ink-soft">
          <T k="lessons.progress" params={{ done, total: LESSONS.length }} />
        </p>

        <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {LESSONS.map((lesson, i) => {
            const complete = !!progress.lessons[lesson.id]
            const open = isUnlocked(lesson.id, progress)
            const body = (
              <>
                <span className="flex items-center justify-between gap-2">
                  <span className={`grid size-10 place-items-center rounded-full font-bold ${complete ? 'bg-jade text-paper' : 'bg-gold-soft/60 text-lacquer'}`}>
                    {complete ? '✓' : i + 1}
                  </span>
                  {!open && <span aria-hidden="true">🔒</span>}
                </span>
                <span className="text-lg font-bold text-ink">
                  <Rendered t={localText(lesson.title, lang)} />
                </span>
                <span className="text-sm text-ink-soft">
                  <Rendered t={term(lesson.conceptId, lang)} />
                  {complete && (
                    <>
                      {' · '}
                      <T k="lessons.done" />
                    </>
                  )}
                </span>
                {!open && (
                  <span className="text-sm text-ink-soft">
                    <T k="lessons.locked" />
                  </span>
                )}
              </>
            )
            const card = 'flex h-full flex-col gap-2 rounded-2xl bg-white/70 p-5 shadow-sm ring-1 ring-gold-soft'
            return (
              <li key={lesson.id}>
                {open ? (
                  <Link to={`/lessons/${lesson.id}`} className={`${card} border-t-4 border-lacquer transition hover:-translate-y-0.5 hover:shadow-md`}>
                    {body}
                  </Link>
                ) : (
                  <div className={`${card} border-t-4 border-paper-deep opacity-70`} aria-disabled="true">
                    {body}
                  </div>
                )}
              </li>
            )
          })}
        </ol>
      </main>
      <SiteFooter />
    </div>
  )
}
