import { describe, expect, it } from 'vitest'
import { checkSuccess, materialBalance } from './success'
import { replaySolution } from './script'
import type { Lesson, SuccessRule } from './types'

// Synthetic positions. White is the learner unless stated.
const judge = (rule: SuccessRule, fen: string, playerMoves: number, startFen = fen) =>
  checkSuccess(rule, { startFen, fen, player: 'w', playerMoves })

describe('materialBalance', () => {
  it('counts material from one side, ignoring kings', () => {
    expect(materialBalance('4k3/8/8/8/8/8/8/R3K3 w - - 0 1', 'w')).toBe(5)
    expect(materialBalance('4k3/8/8/8/8/8/8/R3K3 w - - 0 1', 'b')).toBe(-5)
  })
})

describe('checkSuccess', () => {
  const mate = { type: 'checkmate', params: { maxMoves: 1 } } as const

  it('checkmate: passes when the learner has mated', () => {
    expect(judge(mate, '3R2k1/5ppp/8/8/8/8/5PPP/6K1 b - - 1 1', 1)).toBe('pass')
  })
  it('checkmate: fails when out of moves, pending before that', () => {
    expect(judge(mate, '6k1/5ppp/8/8/8/8/5PPP/3R2K1 b - - 1 1', 1)).toBe('fail')
    expect(judge({ type: 'checkmate', params: { maxMoves: 2 } }, '6k1/5ppp/8/8/8/8/5PPP/3R2K1 b - - 1 1', 1)).toBe('pending')
  })
  it('any rule fails when the learner is mated or the game is drawn', () => {
    const survive = { type: 'survive-n-moves', params: { moves: 3, maxMaterialLoss: 0 } } as const
    expect(judge(survive, '6k1/7p/8/8/8/8/5PPP/3r2K1 w - - 0 1', 1)).toBe('fail') // learner mated
    expect(judge(survive, '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', 1)).toBe('fail') // stalemate
  })

  it('give-check: passes on check, fails without one once out of moves', () => {
    const rule = { type: 'give-check', params: { maxMoves: 1 } } as const
    expect(judge(rule, '4k3/8/8/7Q/8/8/8/4K3 b - - 1 1', 1)).toBe('pass')
    expect(judge(rule, '4k3/8/8/6Q1/8/8/8/4K3 b - - 1 1', 1)).toBe('fail')
  })

  it('piece-on-square: needs the learner’s piece of that type on the square', () => {
    const rule = { type: 'piece-on-square', params: { piece: 'n', square: 'e5', maxMoves: 2 } } as const
    expect(judge(rule, '7k/7p/8/4N3/8/8/7P/K7 b - - 1 1', 2)).toBe('pass')
    expect(judge(rule, '7k/7p/8/4n3/8/8/7P/K7 b - - 1 1', 1)).toBe('pending') // black's knight doesn't count
    expect(judge(rule, '7k/7p/8/8/8/5N2/7P/K7 b - - 1 1', 2)).toBe('fail')
  })

  it('material-gain: waits for the reply, then compares with the start', () => {
    const rule = { type: 'material-gain', params: { amount: 3, maxMoves: 1 } } as const
    const start = '4k3/8/8/8/3n4/8/8/3RK3 w - - 0 1'
    expect(judge(rule, '4k3/8/8/8/3R4/8/8/4K3 b - - 0 1', 1, start)).toBe('pending') // opponent to reply
    expect(judge(rule, '3k4/8/8/8/3R4/8/8/4K3 w - - 1 2', 1, start)).toBe('pass')
    expect(judge(rule, '3k4/8/8/8/8/8/8/3RK3 w - - 1 2', 1, '4k3/8/8/8/8/8/8/3RK3 w - - 0 1')).toBe('fail')
  })

  it('survive-n-moves: fails on material loss, passes after enough moves', () => {
    const rule = { type: 'survive-n-moves', params: { moves: 2, maxMaterialLoss: 0 } } as const
    const start = '4k3/8/8/8/8/8/8/3RK3 w - - 0 1'
    expect(judge(rule, '4k3/8/8/8/8/8/8/R3K3 w - - 2 2', 1, start)).toBe('pending')
    expect(judge(rule, '4k3/8/8/8/8/8/8/R3K3 w - - 4 3', 2, start)).toBe('pass')
    expect(judge(rule, '4k3/8/8/8/8/8/8/4K3 w - - 0 2', 1, start)).toBe('fail')
  })
})

describe('replaySolution', () => {
  const base: Lesson = {
    id: 'test',
    conceptId: 'fork',
    level: 'beginner',
    title: { en: 't', my: '' },
    instructions: { en: 'i', my: '' },
    startFen: 'r3k3/7p/8/3N4/8/8/7P/4K3 w - - 0 1',
    playerColor: 'white',
    opponent: { mode: 'scripted', skill: 0, script: [{ expect: ['d5c7'], reply: 'e8e7' }, { expect: ['c7a8'], reply: 'e7d7' }] },
    solution: ['d5c7', 'c7a8'],
    hints: [],
    success: { type: 'material-gain', params: { amount: 3, maxMoves: 2 } },
    feedback: { onGoodMove: { en: 'g', my: '' }, onWrongMove: { en: 'w', my: '' } },
    next: [],
  }
  it('passes a correct scripted line', () => {
    expect(replaySolution(base)).toEqual({ verdict: 'pass' })
  })
  it('reports a solution move outside the script', () => {
    expect(replaySolution({ ...base, solution: ['d5f6'] }).error).toMatch(/expect/)
  })
  it('reports a missing or illegal reply', () => {
    const script = [{ expect: ['d5c7'], reply: 'e8e5' }]
    expect(replaySolution({ ...base, opponent: { ...base.opponent, script } }).error).toMatch(/no legal scripted reply/)
  })
})
