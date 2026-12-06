import { describe, expect, it } from 'vitest'
import { initialNodes3d, settle, type SimLink } from './forceLayout'
import { facing, nearestAngle, project } from './project'

describe('project', () => {
  it('leaves the centre in the middle and shrinks points further away', () => {
    const cam = { yaw: 0, pitch: 0, zoom: 1, focal: 400 }
    expect(project({ x: 0, y: 0, z: 0 }, cam)).toMatchObject({ x: 0, y: 0, scale: 1 })
    expect(project({ x: 10, y: 0, z: 100 }, cam).scale).toBeLessThan(1)
    expect(project({ x: 10, y: 0, z: -100 }, cam).scale).toBeGreaterThan(1)
  })

  it('a half turn of yaw mirrors x and brings the back to the front', () => {
    const p = project({ x: 10, y: 5, z: 50 }, { yaw: Math.PI, pitch: 0, zoom: 1, focal: 400 })
    expect(p.depth).toBeCloseTo(-50)
    expect(p.x).toBeLessThan(0)
  })
})

describe('facing', () => {
  it.each([
    { x: 30, y: 10, z: 40 },
    { x: -20, y: -35, z: -5 },
    { x: 0, y: 0, z: 60 },
  ])('turns %o to the front and centre', (p) => {
    const { yaw, pitch } = facing(p)
    const q = project(p, { yaw, pitch, zoom: 1, focal: 400 })
    expect(q.x).toBeCloseTo(0)
    expect(q.y).toBeCloseTo(0)
    expect(q.depth).toBeLessThan(0)
  })
})

it('nearestAngle takes the short way round', () => {
  expect(nearestAngle(0.1, Math.PI * 2 - 0.1)).toBeCloseTo(-0.1)
  expect(nearestAngle(Math.PI * 4, 0.5)).toBeCloseTo(Math.PI * 4 + 0.5)
})

it('3D layout settles to finite positions with linked nodes near each other', () => {
  const links: SimLink[] = [
    { source: 0, target: 1 },
    { source: 1, target: 2 },
  ]
  const nodes = initialNodes3d(12)
  settle(nodes, links)
  const dist = (a: number, b: number) => Math.hypot(nodes[a]!.x - nodes[b]!.x, nodes[a]!.y - nodes[b]!.y, nodes[a]!.z! - nodes[b]!.z!)
  expect(nodes.every((n) => [n.x, n.y, n.z].every(Number.isFinite))).toBe(true)
  const pairs = nodes.flatMap((_, a) => nodes.map((__, b) => [a, b] as const).filter(([x, y]) => x < y))
  const mean = pairs.reduce((sum, [a, b]) => sum + dist(a, b), 0) / pairs.length
  expect(dist(0, 1)).toBeLessThan(mean)
  expect(dist(1, 2)).toBeLessThan(mean)
  expect(nodes.some((n) => Math.abs(n.z!) > 5)).toBe(true) // really uses depth
})
