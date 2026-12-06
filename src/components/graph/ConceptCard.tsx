import { Link } from 'react-router'
import { term, type TermId } from '../../i18n'
import { useLang } from '../../i18n/I18nProvider'
import { Rendered, T } from '../../i18n/T'
import { CONCEPT_BY_ID, dependentsOf, localText, type Concept } from '../../lib/concepts'
import { LESSON_BY_ID } from '../../lib/lessons'
import { useProgress } from '../../lib/progress'
import { CARD } from '../ui/card'
import { CATEGORY_COLOR } from './colors'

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
              className="inline-flex h-8 items-center gap-2 rounded-md border border-border px-2.5 text-xs font-medium transition-colors hover:bg-muted"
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
    <article className={`${CARD} p-6`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap gap-2 text-sm">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-border px-2 py-0.5 text-xs font-medium">
            <span className="size-2.5 rounded-full" style={{ background: CATEGORY_COLOR[concept.category] }} aria-hidden="true" />
            <T k={`category.${concept.category}`} />
          </span>
          <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium">
            <T k={`level.${concept.level}`} />
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="-mt-2 -mr-2 grid size-9 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <span aria-hidden="true" className="text-xl leading-none">×</span>
          <span className="sr-only">
            <T k="concept.close" />
          </span>
        </button>
      </div>

      <h2 className="mt-4 text-xl font-semibold tracking-tight text-foreground">
        <Rendered t={name} />
      </h2>
      {/* Show the English term too, to help learners connect with English chess material. */}
      {name.lang === 'my' && (
        <p lang="en" className="text-sm text-muted-foreground">
          {term(concept.id, 'en').text}
        </p>
      )}

      <p className="mt-3 text-sm text-muted-foreground">
        <Rendered t={localText(concept.summary, lang)} />
      </p>

      <h3 className="mt-6 mb-2 text-xs font-semibold tracking-wide text-muted-foreground">
        <T k="concept.learnFirst" />
      </h3>
      {concept.prerequisites.length > 0 ? (
        <ConceptChips ids={concept.prerequisites} onPick={onPick} />
      ) : (
        <p className="text-sm text-muted-foreground">
          <T k="concept.startingPoint" />
        </p>
      )}

      <h3 className="mt-6 mb-2 text-xs font-semibold tracking-wide text-muted-foreground">
        <T k="concept.leadsTo" />
      </h3>
      {dependents.length > 0 ? (
        <ConceptChips ids={dependents} onPick={onPick} />
      ) : (
        <p className="text-sm text-muted-foreground">
          <T k="concept.nothingYet" />
        </p>
      )}

      <h3 className="mt-6 mb-2 text-xs font-semibold tracking-wide text-muted-foreground">
        <T k="concept.lessons" />
      </h3>
      {lessons.length > 0 ? (
        <ul className="space-y-2">
          {lessons.map((l) => (
            <li key={l.id}>
              <Link
                to={`/lessons/${l.id}`}
                className="flex h-10 items-center gap-2 rounded-md border border-border px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                <span className={progress.lessons[l.id] ? 'text-primary' : 'text-muted-foreground'} aria-hidden="true">{progress.lessons[l.id] ? '✓' : '▶'}</span> <Rendered t={localText(l.title, lang)} />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          <T k="concept.noLessons" />
        </p>
      )}
    </article>
  )
}
