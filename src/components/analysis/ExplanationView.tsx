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
      <p className="text-base text-foreground">
        <Rendered t={renderMessage(short, lang)} />
      </p>
      {detailed.length > 0 && (
        <div>
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            className="inline-flex h-9 items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            <span aria-hidden="true" className={`transition-transform ${open ? 'rotate-90' : ''}`}>›</span>
            {open ? <T k="explain.lessDetail" /> : <T k="explain.moreDetail" />}
          </button>
          {open && (
            <ul className="mt-1 space-y-2 border-l-2 border-border pl-4 text-sm text-foreground">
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
          <span className="text-muted-foreground">
            <T k="explain.learnMore" />
          </span>
          {conceptIds.map((id) => (
            <Link key={id} to={`/graph?c=${id}`} className="inline-flex h-8 items-center rounded-md border border-border px-2.5 text-xs font-medium hover:bg-muted">
              <Rendered t={term(id, lang)} />
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
