import { Link } from 'react-router'
import { term, type TermId } from '../../i18n'
import { useLang } from '../../i18n/I18nProvider'
import { Rendered, T } from '../../i18n/T'
import { CONCEPT_BY_ID, dependentsOf, localText, type Concept } from '../../lib/concepts'
import { LESSON_BY_ID } from '../../lib/lessons'
import { useProgress } from '../../lib/progress'
import { CATEGORY_COLOR } from './KnowledgeGraph'

function ConceptChips({ ids, onPick }: { ids: string[]; onPick: (id: string) => void }) {
  const { lang } = useLang()
  return (
    <ul className="flex flex-wrap gap-2">
      {ids.map((id) => {
        const c = CONCEPT_BY_ID.get(id)!
        return (
          <li key={id}>
            <button
              type="button"
              onClick={() => onPick(id)}
              className="inline-flex min-h-10 items-center gap-2 rounded-full bg-paper px-3 text-sm ring-1 ring-gold-soft transition-colors hover:bg-gold-soft/50"
            >
              <span className="size-2.5 rounded-full" style={{ background: CATEGORY_COLOR[c.category] }} aria-hidden="true" />
              <Rendered t={term(id as TermId, lang)} />
            </button>
          </li>
        )
      })}
    </ul>
  )
}

export function ConceptCard({
  concept,
  onPick,
  onClose,
}: {
  concept: Concept
  onPick: (id: string) => void
  onClose: () => void
}) {
  const { lang } = useLang()
  const name = term(concept.id, lang)
  const dependents = dependentsOf(concept.id).map((c) => c.id as string)
  const lessons = concept.relatedLessons.flatMap((id) => LESSON_BY_ID.get(id) ?? [])
  const progress = useProgress()

  return (
    <article className="rounded-2xl border-t-4 bg-white/80 p-5 shadow-sm ring-1 ring-gold-soft md:p-6" style={{ borderTopColor: CATEGORY_COLOR[concept.category] }}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap gap-2 text-sm">
          <span className="inline-flex items-center gap-2 rounded-full bg-paper-deep px-3 py-0.5 ring-1 ring-gold-soft">
            <span className="size-2.5 rounded-full" style={{ background: CATEGORY_COLOR[concept.category] }} aria-hidden="true" />
            <T k={`category.${concept.category}`} />
          </span>
          <span className="rounded-full bg-paper-deep px-3 py-0.5 ring-1 ring-gold-soft">
            <T k={`level.${concept.level}`} />
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="-mr-2 -mt-2 grid size-10 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-paper-deep"
        >
          <span aria-hidden="true" className="text-xl leading-none">×</span>
          <span className="sr-only">
            <T k="concept.close" />
          </span>
        </button>
      </div>

      <h2 className="mt-3 text-2xl font-bold text-ink">
        <Rendered t={name} />
      </h2>
      {/* Show the English term too, to help learners connect with English chess material. */}
      {name.lang === 'my' && (
        <p lang="en" className="text-sm text-ink-soft">
          {term(concept.id, 'en').text}
        </p>
      )}

      <p className="mt-3 text-base text-ink">
        <Rendered t={localText(concept.summary, lang)} />
      </p>

      <h3 className="mt-5 mb-2 text-sm font-bold text-ink-soft">
        <T k="concept.learnFirst" />
      </h3>
      {concept.prerequisites.length > 0 ? (
        <ConceptChips ids={concept.prerequisites} onPick={onPick} />
      ) : (
        <p className="text-sm text-ink-soft">
          <T k="concept.startingPoint" />
        </p>
      )}

      <h3 className="mt-5 mb-2 text-sm font-bold text-ink-soft">
        <T k="concept.leadsTo" />
      </h3>
      {dependents.length > 0 ? (
        <ConceptChips ids={dependents} onPick={onPick} />
      ) : (
        <p className="text-sm text-ink-soft">
          <T k="concept.nothingYet" />
        </p>
      )}

      <h3 className="mt-5 mb-2 text-sm font-bold text-ink-soft">
        <T k="concept.lessons" />
      </h3>
      {lessons.length > 0 ? (
        <ul className="space-y-2">
          {lessons.map((l) => (
            <li key={l.id}>
              <Link
                to={`/lessons/${l.id}`}
                className="flex min-h-11 items-center gap-2 rounded-xl bg-lacquer/5 px-4 font-bold text-lacquer ring-1 ring-lacquer/20 transition-colors hover:bg-lacquer/10"
              >
                {progress.lessons[l.id] ? '✓' : '▶'} <Rendered t={localText(l.title, lang)} />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-soft">
          <T k="concept.noLessons" />
        </p>
      )}
    </article>
  )
}
