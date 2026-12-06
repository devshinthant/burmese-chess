import { useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { term, translate } from '../i18n'
import { useLang } from '../i18n/I18nProvider'
import { Rendered, T } from '../i18n/T'
import { SiteHeader } from '../components/SiteHeader'
import { ConceptCard } from '../components/graph/ConceptCard'
import { CATEGORY_COLOR, KnowledgeGraph, type GraphHandle } from '../components/graph/KnowledgeGraph'
import { CATEGORIES, CONCEPT_BY_ID, CONCEPTS } from '../lib/concepts'

function Search({ onPick }: { onPick: (id: string) => void }) {
  const { lang } = useLang()
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  // Match the Burmese and the English name, so either can be typed.
  const matches = q
    ? CONCEPTS.filter((c) => [term(c.id, 'my').text, term(c.id, 'en').text].some((n) => n.toLowerCase().includes(q))).slice(0, 6)
    : []

  return (
    <div className="relative w-full md:w-72">
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && matches[0]) {
            onPick(matches[0].id)
            setQuery('')
          }
        }}
        placeholder={translate('graph.search', lang).text}
        aria-label={translate('graph.search', lang).text}
        className="min-h-11 w-full rounded-full bg-white/80 px-4 text-base ring-1 ring-gold-soft outline-none placeholder:text-ink-soft/70 focus:ring-2 focus:ring-gold"
      />
      {q && (
        <ul className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-2xl bg-white shadow-lg ring-1 ring-gold-soft">
          {matches.length === 0 && (
            <li className="px-4 py-3 text-sm text-ink-soft">
              <T k="graph.noResults" />
            </li>
          )}
          {matches.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => {
                  onPick(c.id)
                  setQuery('')
                }}
                className="flex min-h-11 w-full items-center gap-3 px-4 text-left hover:bg-paper-deep"
              >
                <span className="size-2.5 rounded-full" style={{ background: CATEGORY_COLOR[c.category] }} aria-hidden="true" />
                <Rendered t={term(c.id, lang)} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Legend({ className = '' }: { className?: string }) {
  return (
    <ul className={`flex flex-wrap gap-x-3 gap-y-1 text-sm ${className}`}>
      {CATEGORIES.map((cat) => (
        <li key={cat} className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full" style={{ background: CATEGORY_COLOR[cat] }} aria-hidden="true" />
          <T k={`category.${cat}`} />
        </li>
      ))}
      <li className="flex items-center gap-1.5">
        <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true">
          <circle cx="6" cy="6" r="5.5" fill="var(--color-ink-soft)" />
          <circle cx="6" cy="6" r="2.3" fill="var(--color-paper)" />
        </svg>
        <T k="level.intermediate" />
      </li>
    </ul>
  )
}

export default function GraphPage() {
  const { lang } = useLang()
  const [params, setParams] = useSearchParams()
  const graph = useRef<GraphHandle>(null)

  // The selection lives in the URL (?c=fork) so a concept can be linked to directly.
  const selectedId = params.get('c')
  const selected = selectedId ? (CONCEPT_BY_ID.get(selectedId) ?? null) : null
  const select = (id: string | null) => setParams(id ? { c: id } : {}, { replace: true })
  const pickAndFocus = (id: string) => {
    select(id)
    graph.current?.focus(id)
  }

  const labelOf = useMemo(() => (c: (typeof CONCEPTS)[number]) => term(c.id, lang).text, [lang])

  const control = 'grid size-11 place-items-center rounded-full bg-paper text-lg text-ink shadow-sm ring-1 ring-gold-soft hover:bg-paper-deep'

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader wide />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-10 sm:px-6 lg:px-8">
        <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-ink md:text-3xl">
              <T k="graph.title" />
            </h1>
            <p className="mt-1 max-w-2xl text-ink-soft">
              <T k="graph.intro" /> <T k="graph.conceptCount" params={{ count: CONCEPTS.length }} />
            </p>
          </div>
          <Search onPick={pickAndFocus} />
        </div>

        {/* Desktop: graph and card side by side. Phone: card below the graph. */}
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <section
            className="relative h-[55dvh] min-h-[22rem] overflow-hidden rounded-2xl bg-paper-deep/40 ring-1 ring-gold-soft lg:h-[calc(100dvh-14rem)] lg:min-h-[32rem]"
            style={{ backgroundImage: 'radial-gradient(var(--color-gold-soft) 1px, transparent 1px)', backgroundSize: '22px 22px' }}
          >
            <KnowledgeGraph ref={graph} concepts={CONCEPTS} labelOf={labelOf} selectedId={selectedId} onSelect={select} />
            {/* Overlaid from tablet up; on phones they sit below the graph to leave it room. */}
            <Legend className="pointer-events-none absolute top-3 left-3 hidden max-w-[calc(100%-1.5rem)] rounded-xl bg-paper/85 px-3 py-2 ring-1 ring-gold-soft backdrop-blur-sm sm:flex" />
            <p className="pointer-events-none absolute bottom-3 left-3 hidden max-w-[60%] text-sm text-ink-soft sm:block">
              <T k="graph.hint" />
            </p>
            <div className="absolute right-3 bottom-3 flex flex-col gap-2">
              <button type="button" className={control} onClick={() => graph.current?.zoomBy(1.3)} aria-label={translate('graph.zoomIn', lang).text}>
                +
              </button>
              <button type="button" className={control} onClick={() => graph.current?.zoomBy(1 / 1.3)} aria-label={translate('graph.zoomOut', lang).text}>
                −
              </button>
              <button type="button" className={control} onClick={() => graph.current?.fit()} aria-label={translate('graph.fit', lang).text}>
                <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
                </svg>
              </button>
            </div>
          </section>
          <div className="-mt-1 space-y-1 sm:hidden">
            <Legend />
            <p className="text-sm text-ink-soft">
              <T k="graph.hint" />
            </p>
          </div>

          <aside className="lg:max-h-[calc(100dvh-14rem)] lg:overflow-y-auto">
            {selected ? (
              <ConceptCard concept={selected} onPick={pickAndFocus} onClose={() => select(null)} />
            ) : (
              <div className="rounded-2xl bg-white/60 p-5 text-ink-soft ring-1 ring-gold-soft md:p-6">
                <T k="graph.selectPrompt" />
              </div>
            )}
          </aside>
        </div>
      </main>
    </div>
  )
}
