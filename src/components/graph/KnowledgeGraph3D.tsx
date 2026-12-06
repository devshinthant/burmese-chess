import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { initialNodes3d, settle, type SimLink } from '../../lib/graph/forceLayout'
import { facing, nearestAngle, project, type Camera } from '../../lib/graph/project'
import { CATEGORY_COLOR, MARK_COLOR } from './colors'
import type { GraphProps } from './types'

const TAP_SLOP = 6
const TURN_PER_PX = 0.008
const SPIN_PER_MS = 0.00012
const MAX_PITCH = 1.45
const FOCUS_MS = 650
const clampPitch = (p: number) => Math.max(-MAX_PITCH, Math.min(MAX_PITCH, p))
const ease = (t: number) => 1 - (1 - t) ** 3

type Gesture =
  | { kind: 'turn'; lastX: number; lastY: number; startX: number; startY: number; moved: boolean; index: number | null }
  | { kind: 'pinch'; dist: number; zoom: number }
  | null

const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * The concept graph in 3D: a force layout in space, drawn far-to-near with perspective.
 * Drag to turn it, pinch or scroll to zoom, tap a dot to select. It turns slowly by itself
 * until touched or while a concept is selected.
 */
export function KnowledgeGraph3D({ concepts, labelOf, selectedId, onSelect, marks, ref }: GraphProps) {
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

  // The layout is computed once (deterministic) and centred on the origin.
  const points = useMemo(() => {
    const nodes = initialNodes3d(concepts.length)
    settle(nodes, links)
    const n = nodes.length || 1
    const c = nodes.reduce((a, p) => ({ x: a.x + p.x / n, y: a.y + p.y / n, z: a.z + (p.z ?? 0) / n }), { x: 0, y: 0, z: 0 })
    return nodes.map((p) => ({ x: p.x - c.x, y: p.y - c.y, z: (p.z ?? 0) - c.z }))
  }, [concepts.length, links])
  const extent = useMemo(() => Math.max(1, ...points.map((p) => Math.hypot(p.x, p.y, p.z))), [points])
  /** Far enough that the nearest node is drawn at most ~1.45× and the farthest ~0.75×. */
  const focal = extent * 3.2

  const containerRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [cam, setCam] = useState<Omit<Camera, 'focal'>>({ yaw: 0.6, pitch: -0.35, zoom: 1 })
  const [hovered, setHovered] = useState<number | null>(null)
  const [interacting, setInteracting] = useState(false)
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const gesture = useRef<Gesture>(null)
  const tween = useRef(0)

  // Room for the nearest node at its largest perspective scale.
  const fitZoom = useCallback(
    () => (size.w && size.h ? (Math.min(size.w, size.h) / 2 / (extent * (focal / (focal - extent)))) * 1.15 : 1),
    [size, extent, focal],
  )

  useEffect(() => {
    const el = containerRef.current!
    const observer = new ResizeObserver(([entry]) => setSize({ w: entry!.contentRect.width, h: entry!.contentRect.height }))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // First view: fitted, and turned towards the concept from the URL if there is one.
  const fitted = useRef(false)
  useEffect(() => {
    if (fitted.current || !size.w || !size.h) return
    fitted.current = true
    const i = selectedId === null ? undefined : index.get(selectedId)
    setCam((c) => ({ ...c, ...(i === undefined ? {} : facing(points[i]!)), zoom: fitZoom() }))
  }, [size, fitZoom, selectedId, index, points])

  // Gentle turning while idle.
  const spinning = !interacting && selectedId === null && hovered === null
  useEffect(() => {
    if (!spinning || prefersReducedMotion()) return
    let raf = 0
    let last = performance.now()
    const loop = (now: number) => {
      const dt = Math.min(now - last, 50)
      last = now
      setCam((c) => ({ ...c, yaw: c.yaw + dt * SPIN_PER_MS }))
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [spinning])

  useEffect(() => () => cancelAnimationFrame(tween.current), [])

  /** Animates the camera to `target` (instantly when the user prefers reduced motion). */
  const animateTo = useCallback((target: Partial<Omit<Camera, 'focal'>>) => {
    cancelAnimationFrame(tween.current)
    setCam((from) => {
      const to = { ...from, ...target, ...(target.yaw === undefined ? {} : { yaw: nearestAngle(from.yaw, target.yaw) }) }
      if (prefersReducedMotion()) return to
      const start = performance.now()
      const step = (now: number) => {
        const t = ease(Math.min(1, (now - start) / FOCUS_MS))
        setCam({
          yaw: from.yaw + (to.yaw - from.yaw) * t,
          pitch: from.pitch + (to.pitch - from.pitch) * t,
          zoom: from.zoom + (to.zoom - from.zoom) * t,
        })
        if (t < 1) tween.current = requestAnimationFrame(step)
      }
      tween.current = requestAnimationFrame(step)
      return from
    })
  }, [])

  const zoomBy = useCallback((factor: number) => {
    const base = fitZoom()
    setCam((c) => ({ ...c, zoom: Math.min(base * 4, Math.max(base * 0.4, c.zoom * factor)) }))
  }, [fitZoom])

  useImperativeHandle(
    ref,
    () => ({
      focus(id) {
        const i = index.get(id)
        if (i !== undefined) animateTo({ ...facing(points[i]!), zoom: Math.max(cam.zoom, fitZoom() * 1.3) })
      },
      zoomBy,
      fit: () => animateTo({ zoom: fitZoom(), pitch: -0.35 }),
    }),
    [index, points, animateTo, zoomBy, fitZoom, cam.zoom],
  )

  useEffect(() => {
    const svg = svgRef.current!
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      zoomBy(Math.exp(-e.deltaY * 0.0015))
    }
    svg.addEventListener('wheel', onWheel, { passive: false })
    return () => svg.removeEventListener('wheel', onWheel)
  }, [zoomBy])

  const local = (e: { clientX: number; clientY: number }) => {
    const rect = svgRef.current!.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    svgRef.current!.setPointerCapture(e.pointerId)
    cancelAnimationFrame(tween.current)
    const p = local(e)
    pointers.current.set(e.pointerId, p)
    setInteracting(true)
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      gesture.current = { kind: 'pinch', dist: Math.hypot(a!.x - b!.x, a!.y - b!.y) || 1, zoom: cam.zoom }
      return
    }
    if (pointers.current.size > 2) return
    const hit = (e.target as Element).closest('[data-index]')
    const i = hit ? Number(hit.getAttribute('data-index')) : null
    gesture.current = { kind: 'turn', lastX: p.x, lastY: p.y, startX: p.x, startY: p.y, moved: false, index: i }
  }

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!pointers.current.has(e.pointerId)) return
    const p = local(e)
    pointers.current.set(e.pointerId, p)
    const g = gesture.current
    if (!g) return
    if (g.kind === 'pinch') {
      const [a, b] = [...pointers.current.values()]
      const base = fitZoom()
      const zoom = (g.zoom * Math.hypot(a!.x - b!.x, a!.y - b!.y)) / g.dist
      setCam((c) => ({ ...c, zoom: Math.min(base * 4, Math.max(base * 0.4, zoom)) }))
      return
    }
    if (Math.hypot(p.x - g.startX, p.y - g.startY) > TAP_SLOP) g.moved = true
    const dx = p.x - g.lastX
    const dy = p.y - g.lastY
    g.lastX = p.x
    g.lastY = p.y
    if (g.moved) setCam((c) => ({ ...c, yaw: c.yaw - dx * TURN_PER_PX, pitch: clampPitch(c.pitch + dy * TURN_PER_PX) }))
  }

  const onPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!pointers.current.delete(e.pointerId)) return
    const g = gesture.current
    if (g?.kind === 'turn' && !g.moved && e.type === 'pointerup') {
      onSelect(g.index === null ? null : (concepts[g.index]!.id as string))
    }
    if (pointers.current.size === 0) {
      gesture.current = null
      setInteracting(false)
    }
  }

  // Project every node, then draw far-to-near so nearer nodes cover farther ones.
  const projected = points.map((p) => project(p, { ...cam, focal }))
  const depths = projected.map((p) => p.depth)
  const nearest = Math.min(...depths)
  const span = Math.max(...depths) - nearest || 1
  const far = (i: number) => (projected[i]!.depth - nearest) / span // 0 nearest … 1 farthest
  const order = projected.map((_, i) => i).sort((a, b) => projected[b]!.depth - projected[a]!.depth)

  const cx = size.w / 2
  const cy = size.h / 2
  const zoomFactor = Math.min(1.8, Math.max(0.7, cam.zoom / fitZoom()))
  const radius = (i: number) => (5 + 2.2 * Math.sqrt(neighbours[i]!.size)) * projected[i]!.scale * zoomFactor

  const selected = selectedId === null ? null : (index.get(selectedId) ?? null)
  const focus = hovered ?? selected
  const lit = focus === null ? null : new Set([focus, ...neighbours[focus]!])

  const sortedLinks = [...links].sort(
    (a, b) => projected[b.source]!.depth + projected[b.target]!.depth - projected[a.source]!.depth - projected[a.target]!.depth,
  )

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
          <radialGradient id="kg3d-bg" cx="50%" cy="45%" r="70%">
            <stop offset="0%" stopColor="var(--color-background)" />
            <stop offset="100%" stopColor="var(--color-muted)" />
          </radialGradient>
        </defs>
        <rect width={size.w} height={size.h} fill="url(#kg3d-bg)" />
        <g transform={`translate(${cx},${cy})`}>
          {sortedLinks.map(({ source, target }) => {
            const s = projected[source]!
            const t = projected[target]!
            const on = lit !== null && (source === focus || target === focus)
            const depth = (far(source) + far(target)) / 2
            return (
              <line
                key={`${source}-${target}`}
                x1={s.x}
                y1={s.y}
                x2={t.x}
                y2={t.y}
                stroke={on ? 'var(--color-primary)' : 'var(--color-graph-line)'}
                strokeWidth={on ? 2 : 1.2 * ((s.scale + t.scale) / 2)}
                opacity={lit === null ? 0.55 - depth * 0.4 : on ? 0.95 : 0.06}
              />
            )
          })}
          {order.map((i) => {
            const c = concepts[i]!
            const p = projected[i]!
            const r = radius(i)
            const depth = far(i)
            const dim = lit !== null && !lit.has(i)
            const isSelected = i === selected
            const mark = marks?.get(c.id)
            const showLabel = lit !== null ? lit.has(i) : depth < 0.45 && zoomFactor > 0.8
            const fontSize = Math.min(15, Math.max(10, 12 * p.scale))
            return (
              <g
                key={c.id}
                data-index={i}
                transform={`translate(${p.x},${p.y})`}
                opacity={dim ? 0.12 : 1 - depth * 0.55}
                className="cursor-pointer"
                onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(i)}
                onPointerLeave={() => setHovered((h) => (h === i ? null : h))}
              >
                <circle r={Math.max(r, 14)} fill="transparent" />
                {isSelected && <circle r={r + 6} fill="none" stroke="var(--color-foreground)" strokeWidth={2} />}
                {mark && (
                  <circle r={r + 3} fill="none" stroke={MARK_COLOR[mark]} strokeWidth={2} strokeDasharray={mark === 'weak' ? '3 2' : undefined} />
                )}
                <circle r={r} fill={CATEGORY_COLOR[c.category]} stroke="var(--color-background)" strokeWidth={1.5} />
                {/* A soft highlight makes the dots read as spheres. */}
                <circle r={r * 0.45} cx={-r * 0.3} cy={-r * 0.3} fill="#ffffff" opacity={0.28} />
                {c.level === 'intermediate' && <circle r={r * 0.36} fill="var(--color-background)" />}
                {showLabel && (
                  <text
                    y={r + fontSize * 1.2}
                    textAnchor="middle"
                    fontSize={fontSize}
                    fontWeight={isSelected || i === focus ? 700 : 400}
                    fill="var(--color-foreground)"
                    stroke="var(--color-background)"
                    strokeWidth={3}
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
