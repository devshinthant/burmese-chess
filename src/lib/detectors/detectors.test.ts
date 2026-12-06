import { Chess } from 'chess.js'
import { describe, expect, it } from 'vitest'
import { hangingPieces } from './board'
import { detectMove, has } from './index'

const kinds = (fen: string, uci: string) => detectMove(fen, uci)!.features.map((f) => f.kind)

describe('hanging pieces', () => {
  it('finds an undefended attacked piece', () => {
    const h = hangingPieces(new Chess('4k3/8/8/3n4/8/8/8/3QK3 w - - 0 1'), 'b')
    expect(h.map((x) => [x.piece.square, x.piece.type, x.defended])).toEqual([['d5', 'n', false]])
  })

  it('ignores a defended piece attacked only by a more valuable one', () => {
    expect(hangingPieces(new Chess('4k3/8/4p3/3n4/8/8/8/3QK3 w - - 0 1'), 'b')).toEqual([])
  })

  it('counts a defended piece attacked by a cheaper one', () => {
    const h = hangingPieces(new Chess('4k3/8/4p3/3n4/2P5/8/8/4K3 w - - 0 1'), 'b')
    expect(h.map((x) => [x.piece.square, x.defended, x.attackers[0]!.type])).toEqual([['d5', true, 'p']])
  })

  it('reports the mover’s piece left hanging by a move', () => {
    const d = detectMove('4k3/8/4p3/8/8/2N5/8/4K3 w - - 0 1', 'c3d5')!
    expect(has(d.features, 'hanging')?.piece).toMatchObject({ square: 'd5', type: 'n' })
  })
})

describe('captures', () => {
  it('marks a capture of an undefended piece as free', () => {
    expect(has(detectMove('4k3/8/8/3n4/8/8/8/3QK3 w - - 0 1', 'd1d5')!.features, 'capture')).toMatchObject({ free: true, captured: { type: 'n' } })
  })

  it('marks queen takes defended knight as not free', () => {
    expect(has(detectMove('4k3/8/4p3/3n4/8/8/8/3QK3 w - - 0 1', 'd1d5')!.features, 'capture')).toMatchObject({ free: false })
  })
})

describe('check and checkmate', () => {
  it('detects a back-rank checkmate', () => {
    expect(has(detectMove('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', 'a1a8')!.features, 'checkmate')).toEqual({ kind: 'checkmate', backRank: true })
  })

  it('detects a plain check', () => {
    expect(kinds('4k3/8/8/8/8/8/8/R3K3 w - - 0 1', 'a1a8')).toContain('check')
  })

  it('detects a new mate threat', () => {
    expect(has(detectMove('6k1/5ppp/8/8/8/1P6/1R6/6K1 w - - 0 1', 'b2e2')!.features, 'mate-threat')).toEqual({ kind: 'mate-threat', san: 'Re8#' })
  })
})

describe('fork', () => {
  it('detects a knight forking king and rook', () => {
    const f = has(detectMove('r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', 'b5c7')!.features, 'fork')!
    expect(f.attacker.type).toBe('n')
    expect(f.targets.map((t) => t.type)).toEqual(['k', 'r'])
  })

  it('does not call attacking one piece a fork', () => {
    expect(kinds('4k3/8/8/1N6/8/8/8/4K3 w - - 0 1', 'b5c7')).not.toContain('fork')
  })
})

describe('pin', () => {
  it('detects a bishop pinning a knight to the king', () => {
    const p = has(detectMove('4k3/8/2n5/8/8/8/8/4KB2 w - - 0 1', 'f1b5')!.features, 'pin')!
    expect([p.pinner.type, p.pinned.square, p.behind.type]).toEqual(['b', 'c6', 'k'])
  })

  it('does not report a pin that already existed', () => {
    expect(kinds('4k3/8/2n5/1B6/8/8/8/4K3 w - - 0 1', 'e1d1')).not.toContain('pin')
  })
})

describe('king safety', () => {
  it('detects castling', () => {
    expect(has(detectMove('r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', 'e1g1')!.features, 'castles')).toEqual({ kind: 'castles', side: 'king' })
  })

  it('detects a king walk that loses castling rights', () => {
    expect(kinds('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', 'e1e2')).toContain('loses-castling')
  })

  it('detects a pawn push in front of the castled king', () => {
    expect(kinds('r1bq1rk1/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQ1RK1 w - - 1 6', 'g2g4')).toContain('weakens-pawn-shield')
  })
})

describe('opening', () => {
  const start = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

  it('detects development and center control', () => {
    expect(kinds(start, 'g1f3')).toEqual(expect.arrayContaining(['develops', 'controls-center']))
    expect(kinds(start, 'e2e4')).toContain('controls-center')
  })

  it('detects an early queen sortie', () => {
    expect(kinds('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', 'd1h5')).toContain('early-queen')
  })
})

describe('detectMove', () => {
  it('returns null for an illegal move', () => {
    expect(detectMove('4k3/8/8/8/8/8/8/4K3 w - - 0 1', 'e1e3')).toBeNull()
  })
})

describe('fork targets', () => {
  it('does not count pawns as fork targets', () => {
    // Queen takes on g2, hitting the h1 rook and the e4 pawn: one real target only.
    expect(kinds('r1b1kbnr/pppp1Npp/8/6q1/2BnP3/8/PPPP1PPP/RNBQK2R b KQkq - 0 5', 'g5g2')).not.toContain('fork')
  })
})
