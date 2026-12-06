import { describe, expect, it } from 'vitest'
import { centipawnLoss, classifyMove, isCritical } from './classify'
import { checkmated, formatEvaluation, fromUci, MATE_CP } from './evaluation'

describe('fromUci', () => {
  it('turns side-to-move scores into White-relative evaluations', () => {
    expect(fromUci({ type: 'cp', value: 80 }, 'w')).toEqual({ cp: 80, mate: null })
    expect(fromUci({ type: 'cp', value: 80 }, 'b')).toEqual({ cp: -80, mate: null })
  })

  it('represents mates as large scores that shrink with distance', () => {
    expect(fromUci({ type: 'mate', value: 2 }, 'b')).toEqual({ cp: -(MATE_CP - 2), mate: -2 })
    expect(fromUci({ type: 'mate', value: 0 }, 'w')).toEqual(checkmated('w'))
  })
})

describe('centipawnLoss', () => {
  it('measures loss from the mover’s side', () => {
    expect(centipawnLoss({ cp: 50, mate: null }, { cp: -250, mate: null }, 'w')).toBe(300)
    expect(centipawnLoss({ cp: 50, mate: null }, { cp: -250, mate: null }, 'b')).toBe(0)
  })

  it('ignores differences beyond the cap (still completely winning)', () => {
    const mateIn3 = fromUci({ type: 'mate', value: 3 }, 'w')
    expect(centipawnLoss(mateIn3, { cp: 1200, mate: null }, 'w')).toBe(0)
  })
})

describe('classifyMove', () => {
  it('applies the default thresholds', () => {
    expect(classifyMove(10, false)).toBe('good')
    expect(classifyMove(50, false)).toBe('inaccuracy')
    expect(classifyMove(150, false)).toBe('mistake')
    expect(classifyMove(300, false)).toBe('blunder')
  })

  it('calls the engine’s move best whatever the loss rounding', () => {
    expect(classifyMove(12, true)).toBe('best')
  })

  it('accepts custom thresholds', () => {
    expect(classifyMove(150, false, { inaccuracy: 100, mistake: 200, blunder: 400 })).toBe('inaccuracy')
  })

  it('marks mistakes and blunders as critical', () => {
    expect(isCritical('blunder') && isCritical('mistake') && !isCritical('inaccuracy')).toBe(true)
  })
})

describe('formatEvaluation', () => {
  it('formats pawns and mates', () => {
    expect(formatEvaluation({ cp: 83, mate: null })).toBe('+0.8')
    expect(formatEvaluation({ cp: -150, mate: null })).toBe('−1.5')
    expect(formatEvaluation(fromUci({ type: 'mate', value: 3 }, 'w'))).toBe('M3')
  })
})
