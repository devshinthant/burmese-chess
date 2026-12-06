import { describe, expect, it } from 'vitest'
import { parsePgn, positions, uciToSan } from './game'
import { buildReports, countByClass, type PositionEval } from './report'
import { SAMPLE_PGN } from './samples'

const ev = (cp: number, bestMove: string | null = null): PositionEval => ({ evaluation: { cp, mate: null }, bestMove, pv: [] })

describe('parsePgn', () => {
  it('parses the sample game into moves with positions', () => {
    const game = parsePgn(SAMPLE_PGN)!
    expect(game.moves).toHaveLength(14)
    expect(game.moves[13]!.san).toBe('Nf3#')
    expect(game.moves[6]).toMatchObject({ san: 'Nxe5', uci: 'f3e5', color: 'w', captured: 'p' })
    expect(positions(game)).toHaveLength(15)
  })

  it('rejects invalid input', () => {
    expect(parsePgn('1. e4 e5 2. Ke3 Ke6 3. Qxh7')).toBeNull()
    expect(parsePgn('')).toBeNull()
  })
})

describe('uciToSan', () => {
  it('converts in context', () => {
    expect(uciToSan('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'g1f3')).toBe('Nf3')
    expect(uciToSan('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'e2e5')).toBeNull()
  })
})

describe('buildReports', () => {
  const game = parsePgn('1. e4 e5 2. Qh5 Ke7')!

  it('classifies each move from the evaluations around it', () => {
    const evals = [ev(30, 'e2e4'), ev(30, 'e7e5'), ev(35, 'g1f3'), ev(-20, 'b8c6'), ev(600)]
    const reports = buildReports(game.moves, evals)
    expect(reports.map((r) => r.classification)).toEqual(['best', 'best', 'inaccuracy', 'blunder'])
    expect(reports[3]!.critical).toBe(true)
    expect(countByClass(reports, 'b')).toMatchObject({ best: 1, blunder: 1 })
  })

  it('reports only moves whose positions are evaluated so far', () => {
    expect(buildReports(game.moves, [ev(30), ev(30)])).toHaveLength(1)
  })
})
