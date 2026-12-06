import { describe, expect, it } from 'vitest'
import { parseBestMove, parseInfo } from './uci'

describe('parseInfo', () => {
  it('reads depth, score and principal variation', () => {
    const line = 'info depth 12 seldepth 13 multipv 1 score cp 455 nodes 3152 nps 262666 hashfull 1 time 12 pv e5c7 e1c1 e8g8'
    expect(parseInfo(line)).toEqual({ depth: 12, multipv: 1, score: { type: 'cp', value: 455 }, pv: ['e5c7', 'e1c1', 'e8g8'] })
  })

  it('reads mate scores', () => {
    expect(parseInfo('info depth 5 score mate -2 pv h7h8')?.score).toEqual({ type: 'mate', value: -2 })
  })

  it('ignores lines without a score and bound scores', () => {
    expect(parseInfo('info string NNUE evaluation using nn.nnue')).toBeNull()
    expect(parseInfo('info depth 9 score cp 30 lowerbound nodes 10 pv e2e4')).toBeNull()
  })
})

describe('parseBestMove', () => {
  it('reads the move', () => {
    expect(parseBestMove('bestmove e5c7 ponder e1c1')).toEqual({ bestMove: 'e5c7' })
  })

  it('returns null move when there is none', () => {
    expect(parseBestMove('bestmove (none)')).toEqual({ bestMove: null })
  })

  it('ignores other lines', () => {
    expect(parseBestMove('readyok')).toBeNull()
  })
})
