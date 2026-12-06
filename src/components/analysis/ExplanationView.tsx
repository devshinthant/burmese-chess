import { useState } from 'react'
import { Link } from 'react-router'
import { term } from '../../i18n'
import { useLang } from '../../i18n/I18nProvider'
import { Rendered, T } from '../../i18n/T'
import type { Explanation } from '../../lib/explain/explain'
import { renderMessage } from '../../lib/explain/render'

/** Short explanation, an expandable detailed one, and links to the concepts involved. */
export function ExplanationView({ explanation }: { explanation: Explanation }) {
  const { lang } = useLang()
  const [open, setOpen] = useState(false)
  const { short, detailed, conceptIds } = explanation
  return (
    <div className="space-y-3">
      <p className="text-lg text-ink">
        <Rendered t={renderMessage(short, lang)} />
      </p>
      {detailed.length > 0 && (
        <div>
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            className="inline-flex min-h-10 items-center gap-1 text-sm font-bold text-lacquer"
          >
            <span aria-hidden="true" className={`transition-transform ${open ? 'rotate-90' : ''}`}>›</span>
            {open ? <T k="explain.lessDetail" /> : <T k="explain.moreDetail" />}
          </button>
          {open && (
            <ul className="mt-1 space-y-2 border-l-4 border-gold-soft pl-4 text-ink">
              {detailed.map((m, i) => (
                <li key={i}>
                  <Rendered t={renderMessage(m, lang)} />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {conceptIds.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-ink-soft">
            <T k="explain.learnMore" />
          </span>
          {conceptIds.map((id) => (
            <Link key={id} to={`/graph?c=${id}`} className="inline-flex min-h-9 items-center rounded-full bg-paper px-3 ring-1 ring-gold-soft hover:bg-gold-soft/50">
              <Rendered t={term(id, lang)} />
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
