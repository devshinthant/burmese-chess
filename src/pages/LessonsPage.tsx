import { Link } from 'react-router'
import { term } from '../i18n'
import { useLang } from '../i18n/I18nProvider'
import { Rendered, T } from '../i18n/T'
import { CheckIcon, LockIcon } from '../components/icons'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { Badge } from '../components/ui/badge'
import { CARD } from '../components/ui/card'
import { Progress } from '../components/ui/progress'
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
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
              <T k="lessons.title" />
            </h1>
            <p className="mt-1 max-w-prose text-muted-foreground">
              <T k="lessons.subtitle" />
            </p>
          </div>
          <div className="w-full sm:w-56">
            <p className="mb-2 text-sm text-muted-foreground">
              <T k="lessons.progress" params={{ done, total: LESSONS.length }} />
            </p>
            <Progress value={done / LESSONS.length} />
          </div>
        </div>

        <ol className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {LESSONS.map((lesson, i) => {
            const complete = !!progress.lessons[lesson.id]
            const open = isUnlocked(lesson.id, progress)
            const body = (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-muted-foreground">{String(i + 1).padStart(2, '0')}</span>
                  {complete ? (
                    <Badge variant="outline" className="text-primary">
                      <CheckIcon className="size-3.5" />
                      <T k="lessons.done" />
                    </Badge>
                  ) : (
                    !open && <LockIcon className="size-4 text-muted-foreground" />
                  )}
                </div>
                <h2 className="font-semibold text-foreground">
                  <Rendered t={localText(lesson.title, lang)} />
                </h2>
                <p className="text-sm text-muted-foreground">
                  <Rendered t={term(lesson.conceptId, lang)} />
                </p>
              </>
            )
            return (
              <li key={lesson.id}>
                {open ? (
                  <Link to={`/lessons/${lesson.id}`} className={`${CARD} flex h-full flex-col gap-2 p-5 transition-colors hover:bg-muted/50`}>
                    {body}
                  </Link>
                ) : (
                  <div
                    className="flex h-full flex-col gap-2 rounded-xl border border-dashed border-border p-5 opacity-60"
                    aria-disabled="true"
                  >
                    {body}
                    <p className="text-xs text-muted-foreground">
                      <T k="lessons.locked" />
                    </p>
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
