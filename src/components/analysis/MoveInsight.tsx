import { useMemo } from 'react'
import { formatEvaluation } from '../../lib/analysis/evaluation'
import type { MoveReport } from '../../lib/analysis/report'
import { explainReport } from '../../lib/explain/explain'
import { ExplanationView } from './ExplanationView'

/** Explanation of one analysed move, built from engine results and detected features. */
export function MoveInsight({ report, showNumbers }: { report: MoveReport; showNumbers: boolean }) {
  const explanation = useMemo(() => explainReport(report), [report])
  return (
    <div className="mt-3 space-y-2">
      <ExplanationView explanation={explanation} />
      {showNumbers && (
        <p className="font-mono text-sm text-muted-foreground">
          {formatEvaluation(report.before.evaluation)} → {formatEvaluation(report.after.evaluation)}
        </p>
      )}
    </div>
  )
}
