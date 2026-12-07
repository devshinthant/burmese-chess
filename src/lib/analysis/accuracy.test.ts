import { describe, expect, it } from 'vitest'
import { gameAccuracy, moveAccuracy } from './accuracy'
import { parsePgn } from './game'
import { buildReports, type PositionEval } from './report'

const ev = (cp: number): PositionEval => ({ evaluation: { cp, mate: null }, bestMove: null, pv: [] })
const game = parsePgn('1. e4 e5 2. Qh5 Ke7')!

describe('accuracy', () => {
  // White keeps +0.3 twice; Black drops to +6 on Ke7.
  const reports = buildReports(game.moves, [ev(30), ev(30), ev(30), ev(30), ev(600)])

  it('is about 100 for a move that keeps the evaluation', () => {
    expect(moveAccuracy(reports[0]!)).toBeCloseTo(100, 0)
  })

  it('is low for a blunder, and never below 0', () => {
    const acc = moveAccuracy(reports[3]!)
    expect(acc).toBeLessThan(25)
    expect(acc).toBeGreaterThanOrEqual(0)
  })

  it('does not reward a move that improves the evaluation beyond 100', () => {
    const [r] = buildReports(game.moves.slice(0, 1), [ev(0), ev(300)])
    expect(moveAccuracy(r!)).toBeLessThanOrEqual(100)
  })

  it('averages each side separately', () => {
    expect(gameAccuracy(reports, 'w')).toBeCloseTo(100, 0)
    expect(gameAccuracy(reports, 'b')!).toBeLessThan(65)
    expect(gameAccuracy([], 'w')).toBeNull()
  })
})
