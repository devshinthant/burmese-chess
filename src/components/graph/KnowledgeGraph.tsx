import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from 'react'
import type { Category, Concept } from '../../lib/concepts'
import { FORCES, initialNodes, nextAlpha, settle, tick, type SimLink, type SimNode } from '../../lib/graph/forceLayout'

export const CATEGORY_COLOR: Record<Category, string> = {
  rules: 'var(--color-gold)',
  tactics: 'var(--color-lacquer)',
  strategy: 'var(--color-jade)',
  phases: 'var(--color-sapphire)',
}

export interface GraphHandle {
  focus: (id: string) => void
  zoomBy: (factor: number) => void
  fit: () => void
}

interface Props {
  concepts: Concept[]
  labelOf: (c: Concept) => string
  selectedId: string | null
  onSelect: (id: string | null) => void
  ref?: Ref<GraphHandle>
}

interface View {
  x: number
  y: number
  k: number
}

const MIN_K = 0.3
const MAX_K = 3
const TAP_SLOP = 6
const clampK = (k: number) => Math.min(MAX_K, Math.max(MIN_K, k))

type Gesture =
  | { kind: 'drag'; index: number; startX: number; startY: number; moved: boolean }
  | { kind: 'pan'; lastX: number; lastY: number; startX: number; startY: number; moved: boolean }
  | { kind: 'pinch'; dist: number; k: number; gx: number; gy: number }
  | null

/** Obsidian-style force-directed view of the concept graph. */
export function KnowledgeGraph({ concepts, labelOf, selectedId, onSelect, ref }: Props) {
  const index = useMemo(() => new Map(concepts.map((c, i) => [c.id as string, i])), [concepts])

  const links = useMemo<SimLink[]>(
    () =>
      concepts.flatMap((c, target) =>
        c.prerequisites.flatMap((p) => {
          const source = index.get(p)
          return source === undefined ? [] : [{ source, target }]
        }),
      ),
    [concepts, index],
  )

  const neighbours = useMemo(() => {
    const map = concepts.map(() => new Set<number>())
    for (const { source, target } of links) {
      map[source]!.add(target)
      map[target]!.add(source)
    }
    return map
  }, [concepts, links])

  // Positions are state: each animation frame produces a new array.
  const [nodes, setNodes] = useState<SimNode[]>(() => {
    const start = initialNodes(concepts.length)
    settle(start, links)
    return start
  })
  const alphaRef = useRef(0)
  const rafRef = useRef(0)

  const containerRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 1 })
  const [hovered, setHovered] = useState<number | null>(null)

  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const gesture = useRef<Gesture>(null)

  const radius = useCallback((i: number) => 6.5 + 2.4 * Math.sqrt(neighbours[i]!.size), [neighbours])

  // Keep the simulation running until it cools; dragging reheats it.
  const run = useCallback(() => {
    if (rafRef.current) return
    const loop = () => {
      const alpha = alphaRef.current
      setNodes((prev) => {
        const next = prev.map((n) => ({ ...n }))
        tick(next, links, alpha)
        return next
      })
      alphaRef.current = nextAlpha(alpha)
      rafRef.current = alphaRef.current > FORCES.alphaMin ? requestAnimationFrame(loop) : 0
    }
    rafRef.current = requestAnimationFrame(loop)
  }, [links])

  useEffect(() => () => cancelAnimationFrame(rafRef.current), [])

  /**
   * Fits the whole graph in view. `minK` keeps it readable on small screens (the graph
   * then overflows and can be panned); `centreOn` centres a node instead of the graph.
   */
  const fit = useCallback(
    (minK = MIN_K, centreOn?: number) => {
      if (!size.w || !size.h || nodes.length === 0) return
      // Extra room at the top for the legend overlay and at the bottom for the hint.
      const padX = 32
      const padTop = 64
      const padBottom = 40
      const xs = nodes.map((n) => n.x)
      const ys = nodes.map((n) => n.y)
      const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
      const fitK = Math.min((size.w - padX * 2) / (maxX - minX || 1), (size.h - padTop - padBottom) / (maxY - minY || 1))
      const k = clampK(Math.max(fitK, minK))
      const target = centreOn === undefined ? null : nodes[centreOn]
      const cx = target ? target.x : (minX + maxX) / 2
      const cy = target ? target.y : (minY + maxY) / 2
      setView({ k, x: size.w / 2 - cx * k, y: padTop + (size.h - padTop - padBottom) / 2 - cy * k })
    },
    [size, nodes],
  )

  // Measure the container; set the first view once it has a size.
  const fitted = useRef(false)
  useEffect(() => {
    const el = containerRef.current!
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry!.contentRect
      setSize({ w: width, h: height })
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    if (!fitted.current && size.w && size.h) {
      fitted.current = true
      // Readable first view, centred on the concept from the URL if there is one.
      fit(0.75, selectedId === null ? undefined : index.get(selectedId))
    }
  }, [size, fit, selectedId, index])

  /** Zoom keeping the graph point under screen point (sx, sy) still. */
  const zoomAt = useCallback((factor: number, sx: number, sy: number) => {
    setView((v) => {
      const k = clampK(v.k * factor)
      const gx = (sx - v.x) / v.k
      const gy = (sy - v.y) / v.k
      return { k, x: sx - gx * k, y: sy - gy * k }
    })
  }, [])

  useImperativeHandle(
    ref,
    () => ({
      focus(id) {
        const i = index.get(id)
        if (i === undefined) return
        const n = nodes[i]!
        setView((v) => {
          const k = Math.max(v.k, 1.1)
          return { k, x: size.w / 2 - n.x * k, y: size.h / 2 - n.y * k }
        })
      },
      zoomBy: (factor) => zoomAt(factor, size.w / 2, size.h / 2),
      fit: () => fit(),
    }),
    [index, size, zoomAt, fit, nodes],
  )

  // Wheel zoom needs a non-passive listener to stop the page from scrolling.
  useEffect(() => {
    const svg = svgRef.current!
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const rect = svg.getBoundingClientRect()
      zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - rect.left, e.clientY - rect.top)
    }
    svg.addEventListener('wheel', onWheel, { passive: false })
    return () => svg.removeEventListener('wheel', onWheel)
  }, [zoomAt])

  const local = (e: { clientX: number; clientY: number }) => {
    const rect = svgRef.current!.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }

  const patchNode = (i: number, patch: Partial<SimNode>) =>
    setNodes((prev) => prev.map((n, j) => (j === i ? { ...n, ...patch } : n)))

  const releaseDrag = () => {
    const g = gesture.current
    if (g?.kind === 'drag') patchNode(g.index, { fixed: false })
  }

  const startPinch = () => {
    releaseDrag()
    const [a, b] = [...pointers.current.values()]
    const v = view
    const mx = (a!.x + b!.x) / 2
    const my = (a!.y + b!.y) / 2
    gesture.current = {
      kind: 'pinch',
      dist: Math.hypot(a!.x - b!.x, a!.y - b!.y) || 1,
      k: v.k,
      gx: (mx - v.x) / v.k,
      gy: (my - v.y) / v.k,
    }
  }

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    svgRef.current!.setPointerCapture(e.pointerId)
    const p = local(e)
    pointers.current.set(e.pointerId, p)
    if (pointers.current.size === 2) return startPinch()
    if (pointers.current.size > 2) return

    const hit = (e.target as Element).closest('[data-index]')
    if (hit) {
      const i = Number(hit.getAttribute('data-index'))
      patchNode(i, { fixed: true })
      gesture.current = { kind: 'drag', index: i, startX: p.x, startY: p.y, moved: false }
    } else {
      gesture.current = { kind: 'pan', lastX: p.x, lastY: p.y, startX: p.x, startY: p.y, moved: false }
    }
  }

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!pointers.current.has(e.pointerId)) return
    const p = local(e)
    pointers.current.set(e.pointerId, p)
    const g = gesture.current
    if (!g) return

    if (g.kind === 'pinch') {
      const [a, b] = [...pointers.current.values()]
      const k = clampK((g.k * Math.hypot(a!.x - b!.x, a!.y - b!.y)) / g.dist)
      const mx = (a!.x + b!.x) / 2
      const my = (a!.y + b!.y) / 2
      setView({ k, x: mx - g.gx * k, y: my - g.gy * k })
      return
    }

    if (Math.hypot(p.x - g.startX, p.y - g.startY) > TAP_SLOP) g.moved = true
    if (g.kind === 'pan') {
      const dx = p.x - g.lastX
      const dy = p.y - g.lastY
      g.lastX = p.x
      g.lastY = p.y
      setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }))
    } else if (g.moved) {
      patchNode(g.index, { x: (p.x - view.x) / view.k, y: (p.y - view.y) / view.k, vx: 0, vy: 0 })
      alphaRef.current = Math.max(alphaRef.current, 0.3)
      run()
    }
  }

  const onPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!pointers.current.delete(e.pointerId)) return
    const g = gesture.current
    if (g && g.kind !== 'pinch' && !g.moved && e.type === 'pointerup') {
      // A tap: select the node, or clear the selection on the background.
      onSelect(g.kind === 'drag' ? (concepts[g.index]!.id as string) : null)
    }
    releaseDrag()
    gesture.current = null
    if (g?.kind === 'drag' && g.moved) {
      alphaRef.current = Math.max(alphaRef.current, 0.1)
      run()
    }
  }

  const selected = selectedId === null ? null : (index.get(selectedId) ?? null)
  const focus = hovered ?? selected
  const lit = focus === null ? null : new Set([focus, ...neighbours[focus]!])
  // Labels keep a constant on-screen size; when zoomed far out only highlighted ones show.
  const labelSize = 12 / view.k
  const showAllLabels = view.k > 0.5

  return (
    <div ref={containerRef} className="absolute inset-0">
      <svg
        ref={svgRef}
        width={size.w}
        height={size.h}
        className="block cursor-grab touch-none select-none active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        aria-hidden="true"
      >
        <defs>
          {[
            ['kg-arrow', 'var(--color-ink-soft)'],
            ['kg-arrow-on', 'var(--color-lacquer)'],
          ].map(([id, fill]) => (
            <marker
              key={id}
              id={id}
              viewBox="0 0 10 10"
              refX="10"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              markerUnits="userSpaceOnUse"
              orient="auto"
            >
              <path d="M0 1 L10 5 L0 9 z" fill={fill} />
            </marker>
          ))}
        </defs>
        <g transform={`translate(${view.x},${view.y}) scale(${view.k})`}>
          {links.map(({ source, target }) => {
            const s = nodes[source]!
            const t = nodes[target]!
            const d = Math.hypot(t.x - s.x, t.y - s.y) || 1
            const r = radius(target) + 2
            const on = lit !== null && lit.has(source) && lit.has(target) && (source === focus || target === focus)
            return (
              <line
                key={`${source}-${target}`}
                x1={s.x}
                y1={s.y}
                x2={t.x - ((t.x - s.x) / d) * r}
                y2={t.y - ((t.y - s.y) / d) * r}
                stroke={on ? 'var(--color-lacquer)' : 'var(--color-ink-soft)'}
                opacity={lit === null ? 0.4 : on ? 0.95 : 0.08}
                strokeWidth={(on ? 2 : 1.2) / view.k}
                markerEnd={on ? 'url(#kg-arrow-on)' : 'url(#kg-arrow)'}
              />
            )
          })}
          {concepts.map((c, i) => {
            const n = nodes[i]!
            const r = radius(i)
            const dim = lit !== null && !lit.has(i)
            const isSelected = i === selected
            return (
              <g
                key={c.id}
                data-index={i}
                transform={`translate(${n.x},${n.y})`}
                opacity={dim ? 0.18 : 1}
                className="cursor-pointer"
                onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(i)}
                onPointerLeave={() => setHovered((h) => (h === i ? null : h))}
              >
                {/* A larger invisible circle makes small nodes easy to tap. */}
                <circle r={Math.max(r, 16 / view.k)} fill="transparent" />
                {isSelected && <circle r={r + 5} fill="none" stroke="var(--color-gold)" strokeWidth={3 / view.k} />}
                <circle r={r} fill={CATEGORY_COLOR[c.category]} stroke="var(--color-paper)" strokeWidth={1.5} />
                {c.level === 'intermediate' && <circle r={r * 0.42} fill="var(--color-paper)" />}
                {(showAllLabels || (lit !== null && lit.has(i))) && (
                  <text
                    y={r + labelSize * 1.25}
                    textAnchor="middle"
                    fontSize={labelSize}
                    fontWeight={isSelected || i === focus ? 700 : 400}
                    fill="var(--color-ink)"
                    stroke="var(--color-paper)"
                    strokeWidth={3 / view.k}
                    paintOrder="stroke"
                  >
                    {labelOf(c)}
                  </text>
                )}
              </g>
            )
          })}
        </g>
      </svg>
    </div>
  )
}
