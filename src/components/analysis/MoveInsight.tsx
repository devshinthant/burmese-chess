import { useMemo } from 'react'
import { formatEvaluation } from '../../lib/analysis/evaluation'
import type { MoveReport } from '../../lib/analysis/report'
import { explainMove } from '../../lib/explain/explain'
import { ExplanationView } from './ExplanationView'

/** Explanation of one analysed move, built from engine results and detected features. */
export function MoveInsight({ report, showNumbers }: { report: MoveReport; showNumbers: boolean }) {
  const explanation = useMemo(
    () =>
      explainMove({
        classification: report.classification,
        fenBefore: report.move.fenBefore,
        uci: report.move.uci,
        bestMove: report.before.bestMove,
        reply: report.after.bestMove,
        line: report.after.pv,
        after: report.after.evaluation,
      }),
    [report],
  )
  return (
    <div className="mt-3 space-y-2">
      <ExplanationView explanation={explanation} />
      {showNumbers && (
        <p className="font-mono text-sm text-ink-soft">
          {formatEvaluation(report.before.evaluation)} → {formatEvaluation(report.after.evaluation)}
        </p>
      )}
    </div>
  )
}
