import { term, type TermId } from '../../i18n'
import { useLang } from '../../i18n/I18nProvider'
import { Rendered, T } from '../../i18n/T'
import { CONCEPT_BY_ID, dependentsOf, localText, type Concept } from '../../lib/concepts'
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

      <p className="mt-5 rounded-xl bg-paper-deep/70 px-4 py-3 text-sm text-ink-soft">
        <T k="concept.lessonsComing" params={{ phase: 4 }} />
      </p>
    </article>
  )
}
