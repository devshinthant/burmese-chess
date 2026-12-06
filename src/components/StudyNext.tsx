import { Link } from 'react-router'
import type { TermId } from '../i18n'
import { useLang } from '../i18n/I18nProvider'
import { Rendered, T } from '../i18n/T'
import { localText } from '../lib/concepts'
import { renderMessage } from '../lib/explain/render'
import { isUnlocked, LESSONS } from '../lib/lessons'
import { useProgress } from '../lib/progress'
import { recommend } from '../lib/recommend'
import { Badge } from './ui/badge'
import { button } from './ui/button'
import { CARD } from './ui/card'

/** "Study next" cards on the home page, from the learner's mistakes and lesson progress. */
export function StudyNext() {
  const { lang } = useLang()
  const progress = useProgress()
  const items = recommend(progress, LESSONS, (id) => isUnlocked(id, progress))
  if (items.length === 0) return null

  return (
    <section className="pb-12">
      <h2 className="mb-4 text-xl font-semibold tracking-tight text-foreground">
        <T k="home.next.heading" />
      </h2>
      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {items.map((item) =>
          item.kind === 'weakness' ? (
            <li key={item.conceptId} className={`${CARD} flex flex-col gap-4 p-6`}>
              <Badge variant="outline" className="self-start">
                <span className="size-1.5 rounded-full bg-destructive" aria-hidden="true" />
                <Rendered t={renderMessage({ key: 'recommend.practise', params: {} }, lang)} />
              </Badge>
              <p className="text-foreground">
                <Rendered t={renderMessage({ key: 'recommend.weakness', params: { concept: { term: item.conceptId as TermId }, count: item.count } }, lang)} />
              </p>
              <div className="mt-auto flex flex-wrap gap-2">
                {item.lesson && (
                  <Link to={`/lessons/${item.lesson.id}`} className={button({ size: 'sm' })}>
                    <Rendered t={localText(item.lesson.title, lang)} />
                  </Link>
                )}
                <Link to={`/graph?c=${item.conceptId}`} className={button({ variant: 'outline', size: 'sm' })}>
                  <T k="recommend.readConcept" />
                </Link>
              </div>
            </li>
          ) : (
            <li key={item.lesson.id} className={`${CARD} flex flex-col gap-4 p-6`}>
              <Badge variant="outline" className="self-start">
                <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
                <T k="recommend.nextLesson" />
              </Badge>
              <p className="font-semibold text-foreground">
                <Rendered t={localText(item.lesson.title, lang)} />
              </p>
              <Link to={`/lessons/${item.lesson.id}`} className={`${button({ size: 'sm' })} mt-auto self-start`}>
                <T k="recommend.start" />
              </Link>
            </li>
          ),
        )}
      </ul>
    </section>
  )
}
