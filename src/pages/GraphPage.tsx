import { useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { term, translate } from '../i18n'
import { useLang } from '../i18n/I18nProvider'
import { Rendered, T } from '../i18n/T'
import { SiteHeader } from '../components/SiteHeader'
import { ConceptCard } from '../components/graph/ConceptCard'
import { CATEGORY_COLOR, MARK_COLOR } from '../components/graph/colors'
import { KnowledgeGraph } from '../components/graph/KnowledgeGraph'
import { KnowledgeGraph3D } from '../components/graph/KnowledgeGraph3D'
import type { GraphHandle } from '../components/graph/types'
import { button } from '../components/ui/button'
import { CARD } from '../components/ui/card'
import { CATEGORIES, CONCEPT_BY_ID, CONCEPTS } from '../lib/concepts'
import { useProgress } from '../lib/progress'
import { conceptMarks } from '../lib/recommend'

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
        className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary/40"
      />
      {q && (
        <ul className={`${CARD} absolute inset-x-0 top-full z-20 mt-1 overflow-hidden p-1 shadow-md`}>
          {matches.length === 0 && (
            <li className="px-3 py-2 text-sm text-muted-foreground">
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
                className="flex h-9 w-full items-center gap-2 rounded-sm px-2 text-left text-sm hover:bg-muted"
              >
                <span className="size-2 rounded-full" style={{ background: CATEGORY_COLOR[c.category] }} aria-hidden="true" />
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
  const dot = 'size-2.5 rounded-full'
  return (
    <ul className={`flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground ${className}`}>
      {CATEGORIES.map((cat) => (
        <li key={cat} className="flex items-center gap-1.5">
          <span className={dot} style={{ background: CATEGORY_COLOR[cat] }} aria-hidden="true" />
          <T k={`category.${cat}`} />
        </li>
      ))}
      <li className="flex items-center gap-1.5">
        <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true">
          <circle cx="6" cy="6" r="5.5" fill="var(--color-muted-foreground)" />
          <circle cx="6" cy="6" r="2.3" fill="var(--color-background)" />
        </svg>
        <T k="level.intermediate" />
      </li>
      <li className="flex items-center gap-1.5">
        <span className={`${dot} border-2`} style={{ borderColor: MARK_COLOR.learned }} aria-hidden="true" />
        <T k="graph.learned" />
      </li>
      <li className="flex items-center gap-1.5">
        <span className={`${dot} border-2 border-dashed`} style={{ borderColor: MARK_COLOR.weak }} aria-hidden="true" />
        <T k="graph.weak" />
      </li>
    </ul>
  )
}

type Mode = '3d' | '2d'

export default function GraphPage() {
  const { lang } = useLang()
  const [params, setParams] = useSearchParams()
  const graph = useRef<GraphHandle>(null)
  const progress = useProgress()
  const marks = useMemo(() => conceptMarks(progress, CONCEPTS), [progress])

  // Selection and view live in the URL (?c=fork&view=2d) so they can be linked to directly.
  const selectedId = params.get('c')
  const mode: Mode = params.get('view') === '2d' ? '2d' : '3d'
  const selected = selectedId ? (CONCEPT_BY_ID.get(selectedId) ?? null) : null
  const update = (patch: { c?: string | null; view?: Mode }) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === undefined || (k === 'view' && v === '3d')) next.delete(k)
      else next.set(k, v)
    }
    setParams(next, { replace: true })
  }
  const select = (id: string | null) => update({ c: id })
  const pickAndFocus = (id: string) => {
    select(id)
    graph.current?.focus(id)
  }

  const labelOf = useMemo(() => (c: (typeof CONCEPTS)[number]) => term(c.id, lang).text, [lang])
  const control = `${button({ variant: 'outline', size: 'icon' })} bg-background/90 backdrop-blur`
  const viewProps = { ref: graph, concepts: CONCEPTS, labelOf, selectedId, onSelect: select, marks }

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader wide />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-10 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
              <T k="graph.title" />
            </h1>
            <p className="mt-1 max-w-2xl text-muted-foreground">
              <T k="graph.intro" /> <T k="graph.conceptCount" params={{ count: CONCEPTS.length }} />
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div role="group" aria-label={translate('graph.viewLabel', lang).text} className="inline-flex h-10 shrink-0 items-center rounded-lg bg-muted p-1">
              {(['3d', '2d'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={mode === m}
                  onClick={() => update({ view: m })}
                  className={`h-8 rounded-md px-3 text-sm font-medium ${mode === m ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  <T k={m === '3d' ? 'graph.view3d' : 'graph.view2d'} />
                </button>
              ))}
            </div>
            <Search onPick={pickAndFocus} />
          </div>
        </div>

        {/* Desktop: graph and card side by side. Phone: card below the graph. */}
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <section className={`${CARD} relative h-[55dvh] min-h-[22rem] overflow-hidden lg:h-[calc(100dvh-14rem)] lg:min-h-[32rem]`}>
            {mode === '3d' ? <KnowledgeGraph3D key="3d" {...viewProps} /> : <KnowledgeGraph key="2d" {...viewProps} />}
            {/* Overlaid from tablet up; on phones they sit below the graph to leave it room. */}
            <Legend className="pointer-events-none absolute top-3 left-3 hidden max-w-[calc(100%-1.5rem)] rounded-md border border-border bg-background/90 px-3 py-2 backdrop-blur sm:flex" />
            <p className="pointer-events-none absolute bottom-3 left-3 hidden max-w-[60%] text-xs text-muted-foreground sm:block">
              <T k={mode === '3d' ? 'graph.hint3d' : 'graph.hint'} />
            </p>
            <div className="absolute right-3 bottom-3 flex flex-col gap-2">
              <button type="button" className={control} onClick={() => graph.current?.zoomBy(1.3)} aria-label={translate('graph.zoomIn', lang).text}>
                +
              </button>
              <button type="button" className={control} onClick={() => graph.current?.zoomBy(1 / 1.3)} aria-label={translate('graph.zoomOut', lang).text}>
                −
              </button>
              <button type="button" className={control} onClick={() => graph.current?.fit()} aria-label={translate('graph.fit', lang).text}>
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
                </svg>
              </button>
            </div>
          </section>
          <div className="-mt-1 space-y-1 sm:hidden">
            <Legend />
            <p className="text-xs text-muted-foreground">
              <T k={mode === '3d' ? 'graph.hint3d' : 'graph.hint'} />
            </p>
          </div>

          <aside className="lg:max-h-[calc(100dvh-14rem)] lg:overflow-y-auto">
            {selected ? (
              <ConceptCard concept={selected} onPick={pickAndFocus} onClose={() => select(null)} />
            ) : (
              <div className="rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">
                <T k="graph.selectPrompt" />
              </div>
            )}
          </aside>
        </div>
      </main>
    </div>
  )
}
