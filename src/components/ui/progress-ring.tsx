import type { ReactNode } from 'react'

/** Circular progress (0–1) with content in the middle, e.g. a percentage. */
export function ProgressRing({ value, size = 72, stroke = 7, color, children }: {
  value: number
  size?: number
  stroke?: number
  /** Ring colour; the theme accent by default. */
  color?: string
  children?: ReactNode
}) {
  const r = (size - stroke) / 2
  const length = 2 * Math.PI * r
  const v = Math.max(0, Math.min(1, value))
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-muted" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={length}
          strokeDashoffset={length * (1 - v)}
          className="stroke-primary transition-[stroke-dashoffset] duration-500"
          style={color ? { stroke: color } : undefined}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  )
}
