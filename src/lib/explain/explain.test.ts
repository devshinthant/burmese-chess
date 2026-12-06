import { describe, expect, it } from 'vitest'
import type { MoveReport } from '../analysis/report'
import { explainMove, mistakeConcepts, type ExplainInput } from './explain'
import { renderMessage } from './render'

const even = { cp: 0, mate: null }
const input = (over: Partial<ExplainInput>): ExplainInput => ({
  classification: 'blunder',
  fenBefore: '',
  uci: '',
  bestMove: null,
  reply: null,
  line: [],
  after: even,
  ...over,
})

describe('explainMove', () => {
  it('explains a hung piece from the engine’s refutation', () => {
    const e = explainMove(input({ fenBefore: '4k3/8/4p3/8/8/2N5/8/4K3 w - - 0 1', uci: 'c3d5', bestMove: 'c3e4', reply: 'e6d5', line: ['e6d5'] }))
    expect(e.short).toEqual({ key: 'explain.hangsPiece', params: { piece: { term: 'knight' }, square: 'd5', reply: 'exd5' } })
    expect(e.conceptIds).toContain('hanging-piece')
    expect(renderMessage(e.short, 'en').text).toBe('Your Knight on d5 can now be taken for free.')
  })

  it('explains allowing a back-rank mate, with the reason in detail', () => {
    const e = explainMove(input({ fenBefore: '4r1k1/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1', uci: 'd1a4', bestMove: 'h2h3', reply: 'e8e1', line: ['e8e1'] }))
    expect(e.short.key).toBe('explain.allowsBackRankMate')
    expect(e.detailed.map((m) => m.key)).toEqual(expect.arrayContaining(['explain.detail.backRank', 'explain.detail.bestWas']))
    expect(e.conceptIds).toEqual(expect.arrayContaining(['checkmate', 'back-rank-mate']))
  })

  it('explains a missed fork when there is no direct refutation', () => {
    const e = explainMove(input({ classification: 'mistake', fenBefore: 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', uci: 'e1e2', bestMove: 'b5c7' }))
    expect(e.short).toMatchObject({ key: 'explain.missedFork', params: { best: 'Nc7+', target1: { term: 'king' }, target2: { term: 'rook' } } })
  })

  it('praises a fork', () => {
    const e = explainMove(input({ classification: 'best', fenBefore: 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', uci: 'b5c7', bestMove: 'b5c7' }))
    expect(e.short.key).toBe('explain.goodFork')
    expect(e.detailed.map((m) => m.key)).toContain('explain.check')
  })

  it('praises castling and links the concepts', () => {
    const e = explainMove(input({ classification: 'good', fenBefore: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', uci: 'e1g1', bestMove: 'c2c3' }))
    expect(e.short.key).toBe('explain.castles')
    expect(e.conceptIds).toEqual(['castling', 'king-safety'])
  })

  it('falls back to a plain statement when no feature applies', () => {
    const e = explainMove(input({ classification: 'mistake', fenBefore: '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1', uci: 'e1d1', bestMove: 'e2e4' }))
    expect(e.short).toEqual({ key: 'explain.worse', params: { best: 'e4' } })
  })
})

describe('mistakeConcepts', () => {
  // White hangs a knight (critical), then Black makes a harmless move (not critical).
  const hang = {
    move: { color: 'w', uci: 'c3d5', fenBefore: '4k3/8/4p3/8/8/2N5/8/4K3 w - - 0 1' },
    before: { evaluation: even, bestMove: 'c3e4', pv: [] },
    after: { evaluation: { cp: -300, mate: null }, bestMove: 'e6d5', pv: ['e6d5'] },
    classification: 'blunder',
    critical: true,
  } as unknown as MoveReport
  const quiet = { ...hang, move: { ...hang.move, color: 'b' }, critical: false } as MoveReport

  it('collects the concepts of one side’s critical moves only', () => {
    expect(mistakeConcepts([hang, quiet], 'w')).toContain('hanging-piece')
    expect(mistakeConcepts([hang, quiet], 'b')).toEqual([])
  })
})
