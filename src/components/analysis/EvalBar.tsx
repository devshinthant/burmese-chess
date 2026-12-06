import { formatEvaluation, whiteShare, type Evaluation } from '../../lib/analysis/evaluation'

/** Horizontal evaluation bar; shown only when the user has chosen to see numbers. */
export function EvalBar({ evaluation }: { evaluation: Evaluation | undefined }) {
  const share = evaluation ? whiteShare(evaluation) : 0.5
  return (
    <div className="relative h-6 overflow-hidden rounded-md border border-border bg-zinc-800" aria-hidden="true">
      <div className="absolute inset-y-0 left-0 bg-white transition-[width] duration-300" style={{ width: `${share * 100}%` }} />
      {evaluation && (
        <span className="absolute inset-0 grid place-items-center font-mono text-xs font-bold text-white mix-blend-difference">
          {formatEvaluation(evaluation)}
        </span>
      )}
    </div>
  )
}
