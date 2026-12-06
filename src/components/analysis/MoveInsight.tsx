import { T } from '../../i18n/T'
import { formatEvaluation } from '../../lib/analysis/evaluation'
import { uciToSan } from '../../lib/analysis/game'
import type { MoveReport } from '../../lib/analysis/report'

/** What we can say about a move: for now the engine's preferred move (explanations come next). */
export function MoveInsight({ report, showNumbers }: { report: MoveReport; showNumbers: boolean }) {
  const best = report.before.bestMove ? uciToSan(report.move.fenBefore, report.before.bestMove) : null
  const showBest = best && report.classification !== 'best'
  return (
    <div className="mt-3 space-y-2 text-ink">
      {showBest && (
        <p>
          <T k="analyse.bestWas" params={{ move: best }} />
        </p>
      )}
      {showNumbers && (
        <p className="font-mono text-sm text-ink-soft">
          {formatEvaluation(report.before.evaluation)} → {formatEvaluation(report.after.evaluation)}
        </p>
      )}
    </div>
  )
}
