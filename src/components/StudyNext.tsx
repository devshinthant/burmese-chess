import { Link } from 'react-router'
import type { TermId } from '../i18n'
import { useLang } from '../i18n/I18nProvider'
import { Rendered, T } from '../i18n/T'
import { localText } from '../lib/concepts'
import { renderMessage } from '../lib/explain/render'
import { isUnlocked, LESSONS } from '../lib/lessons'
import { useProgress } from '../lib/progress'
import { recommend } from '../lib/recommend'

const link = 'inline-flex min-h-11 items-center rounded-full px-4 font-bold'

/** "Study next" cards on the home page, from the learner's mistakes and lesson progress. */
export function StudyNext() {
  const { lang } = useLang()
  const progress = useProgress()
  const items = recommend(progress, LESSONS, (id) => isUnlocked(id, progress))
  if (items.length === 0) return null

  return (
    <section className="pb-8 md:pb-12">
      <h2 className="mb-4 flex items-center gap-3 text-xl font-bold text-ink md:text-2xl">
        <span className="h-6 w-1.5 rounded-full bg-jade" aria-hidden="true" />
        <T k="home.next.heading" />
      </h2>
      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {items.map((item) =>
          item.kind === 'weakness' ? (
            <li key={item.conceptId} className="flex flex-col gap-3 rounded-2xl border-l-8 border-lacquer bg-white/80 p-5 shadow-sm ring-1 ring-gold-soft">
              <p className="text-lg text-ink">
                <Rendered t={renderMessage({ key: 'recommend.weakness', params: { concept: { term: item.conceptId as TermId }, count: item.count } }, lang)} />
              </p>
              <div className="mt-auto flex flex-wrap gap-2">
                {item.lesson && (
                  <Link to={`/lessons/${item.lesson.id}`} className={`${link} bg-lacquer text-paper hover:bg-lacquer-deep`}>
                    <T k="recommend.practise" />
                  </Link>
                )}
                <Link to={`/graph?c=${item.conceptId}`} className={`${link} bg-paper text-ink ring-1 ring-gold-soft hover:bg-paper-deep`}>
                  <T k="recommend.readConcept" />
                </Link>
              </div>
            </li>
          ) : (
            <li key={item.lesson.id} className="flex flex-col gap-3 rounded-2xl border-l-8 border-jade bg-white/80 p-5 shadow-sm ring-1 ring-gold-soft">
              <p className="text-sm font-bold text-jade">
                <T k="recommend.nextLesson" />
              </p>
              <p className="text-lg font-bold text-ink">
                <Rendered t={localText(item.lesson.title, lang)} />
              </p>
              <Link to={`/lessons/${item.lesson.id}`} className={`${link} mt-auto self-start bg-jade text-paper hover:opacity-90`}>
                ▶ <T k="recommend.start" />
              </Link>
            </li>
          ),
        )}
      </ul>
    </section>
  )
}
