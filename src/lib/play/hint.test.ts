import { describe, expect, it } from 'vitest'
import { chooseHint } from './hint'

describe('chooseHint', () => {
  it('points to a mate in one without naming the move', () => {
    expect(chooseHint('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', 'a1a8').idea).toEqual({ key: 'hint.mate' })
  })

  it('warns about our own piece under attack first', () => {
    // Black pawn on e6 attacks our knight on d5; best move retreats it.
    const h = chooseHint('4k3/8/4p3/3N4/8/8/8/4K3 w - - 0 1', 'd5c3')
    expect(h.idea).toEqual({ key: 'hint.underAttack', params: { piece: { term: 'knight' }, square: 'd5' } })
  })

  it('names a fork', () => {
    expect(chooseHint('r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', 'b5c7').idea.key).toBe('hint.fork')
  })

  it('names a free piece', () => {
    expect(chooseHint('4k3/8/8/3n4/8/8/8/3QK3 w - - 0 1', 'd1d5').idea.key).toBe('hint.freePiece')
  })

  it('suggests castling when that is the best move', () => {
    expect(chooseHint('r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', 'e1g1').idea.key).toBe('hint.castle')
  })

  it('falls back to a general tip', () => {
    expect(chooseHint('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1', null).idea.key).toBe('hint.general')
  })
})
