import { useEffect, useRef } from 'react'
import type { GameMove } from '../../lib/analysis/game'
import type { MoveReport } from '../../lib/analysis/report'
import { MOVE_CLASS_COLOR, MOVE_CLASS_SYMBOL } from './MoveClassLabel'

interface Props {
  moves: GameMove[]
  reports: MoveReport[]
  /** Position index: 0 is the start, i is after move i−1. */
  index: number
  onSelect: (index: number) => void
}

export function MoveList({ moves, reports, index, onSelect }: Props) {
  const current = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    // Block body: newer browsers return a Promise from scrollIntoView, which must not reach React.
    current.current?.scrollIntoView({ block: 'nearest' })
  }, [index])

  const rows: GameMove[][] = []
  for (const m of moves) {
    if (m.color === 'w' || rows.length === 0) rows.push([m])
    else rows[rows.length - 1]!.push(m)
  }

  const cell = (m: GameMove | undefined) => {
    if (!m) return <span />
    const report = reports[m.ply]
    const active = index === m.ply + 1
    const cls = report?.classification
    const marked = cls && cls !== 'good' && cls !== 'best'
    return (
      <button
        ref={active ? current : undefined}
        type="button"
        onClick={() => onSelect(m.ply + 1)}
        aria-current={active || undefined}
        className={`flex h-9 items-center justify-between gap-1 rounded-md px-2 text-left font-mono text-sm ${
          active ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
        }`}
      >
        <span>{m.san}</span>
        {marked && (
          <span className="rounded px-1 text-xs font-bold" style={{ color: active ? 'var(--color-primary-foreground)' : MOVE_CLASS_COLOR[cls] }}>
            {MOVE_CLASS_SYMBOL[cls]}
          </span>
        )}
      </button>
    )
  }

  return (
    <ol className="grid max-h-72 grid-cols-[2.5rem_1fr_1fr] gap-x-1 gap-y-0.5 overflow-y-auto p-1 lg:max-h-[24rem]">
      {rows.map((row) => {
        const first = row[0]!
        const number = Math.floor(first.ply / 2) + 1
        const white = first.color === 'w' ? first : undefined
        const black = first.color === 'b' ? first : row[1]
        return (
          <li key={first.ply} className="contents">
            <span className="self-center pr-1 text-right font-mono text-xs text-muted-foreground">{number}.</span>
            {cell(white)}
            {cell(black)}
          </li>
        )
      })}
    </ol>
  )
}
