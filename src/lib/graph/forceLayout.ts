/**
 * A small force-directed layout (repulsion between all nodes, springs along links,
 * gentle pull to the centre). Enough for a few hundred nodes; no dependency needed.
 */
export interface SimNode {
  x: number
  y: number
  vx: number
  vy: number
  /** Pinned while being dragged. */
  fixed?: boolean
}

export interface SimLink {
  source: number
  target: number
}

export const FORCES = {
  repulsion: 1100,
  linkDistance: 48,
  linkStrength: 0.35,
  gravity: 0.06,
  velocityDecay: 0.45,
  alphaDecay: 0.025,
  alphaMin: 0.002,
}

/** Deterministic start: a sunflower spiral, so the layout is the same on every visit. */
export function initialNodes(count: number): SimNode[] {
  const golden = Math.PI * (3 - Math.sqrt(5))
  return Array.from({ length: count }, (_, i) => {
    const r = 18 * Math.sqrt(i + 0.5)
    return { x: r * Math.cos(i * golden), y: r * Math.sin(i * golden), vx: 0, vy: 0 }
  })
}

/** Advances the simulation one step at the given temperature (alpha, 1 → 0). */
export function tick(nodes: SimNode[], links: SimLink[], alpha: number): void {
  const n = nodes.length
  for (let i = 0; i < n; i++) {
    const a = nodes[i]!
    for (let j = i + 1; j < n; j++) {
      const b = nodes[j]!
      let dx = a.x - b.x
      let dy = a.y - b.y
      if (dx === 0 && dy === 0) {
        dx = (i - j) * 0.01
        dy = 0.01
      }
      const d2 = Math.max(dx * dx + dy * dy, 25)
      const f = (FORCES.repulsion * alpha) / d2
      a.vx += dx * f
      a.vy += dy * f
      b.vx -= dx * f
      b.vy -= dy * f
    }
  }
  for (const { source, target } of links) {
    const s = nodes[source]!
    const t = nodes[target]!
    const dx = t.x - s.x
    const dy = t.y - s.y
    const d = Math.hypot(dx, dy) || 1
    const k = ((d - FORCES.linkDistance) / d) * alpha * FORCES.linkStrength * 0.5
    s.vx += dx * k
    s.vy += dy * k
    t.vx -= dx * k
    t.vy -= dy * k
  }
  for (const node of nodes) {
    if (node.fixed) {
      node.vx = node.vy = 0
      continue
    }
    node.vx -= node.x * FORCES.gravity * alpha
    node.vy -= node.y * FORCES.gravity * alpha
    node.vx *= 1 - FORCES.velocityDecay
    node.vy *= 1 - FORCES.velocityDecay
    node.x += node.vx
    node.y += node.vy
  }
}

export function nextAlpha(alpha: number): number {
  return alpha * (1 - FORCES.alphaDecay)
}

/** Runs the simulation until it cools down. */
export function settle(nodes: SimNode[], links: SimLink[], alpha = 1): void {
  for (let a = alpha; a > FORCES.alphaMin; a = nextAlpha(a)) tick(nodes, links, a)
}
