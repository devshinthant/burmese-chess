import { describe, expect, it } from 'vitest'
import { initialNodes, settle, type SimLink } from './forceLayout'

const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y)

describe('force layout', () => {
  // Two chains joined at node 0, plus an unconnected node.
  const links: SimLink[] = [
    { source: 0, target: 1 },
    { source: 1, target: 2 },
    { source: 0, target: 3 },
    { source: 3, target: 4 },
  ]

  it('is deterministic', () => {
    const a = initialNodes(6)
    const b = initialNodes(6)
    settle(a, links)
    settle(b, links)
    expect(a).toEqual(b)
  })

  it('settles to finite, separated positions with linked nodes closer than unlinked ones', () => {
    const nodes = initialNodes(6)
    settle(nodes, links)
    for (const n of nodes) {
      expect(Number.isFinite(n.x) && Number.isFinite(n.y)).toBe(true)
    }
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) expect(dist(nodes[i]!, nodes[j]!)).toBeGreaterThan(20)
    }
    const linked = links.map((l) => dist(nodes[l.source]!, nodes[l.target]!))
    const farthestLinked = Math.max(...linked)
    expect(dist(nodes[2]!, nodes[4]!)).toBeGreaterThan(farthestLinked)
  })

  it('keeps a pinned node in place', () => {
    const nodes = initialNodes(4)
    nodes[0] = { x: 50, y: 50, vx: 0, vy: 0, fixed: true }
    settle(nodes, links.slice(0, 2))
    expect(nodes[0]).toMatchObject({ x: 50, y: 50 })
  })
})
