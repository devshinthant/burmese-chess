import { Chess, type Color } from 'chess.js'
import { PIECE_VALUE } from '../chess/pieces'
import type { SuccessRule, Verdict } from './types'

/** Material of `color` minus the opponent's, kings excluded. */
export function materialBalance(fen: string, color: Color): number {
  let balance = 0
  for (const row of new Chess(fen).board()) {
    for (const p of row) {
      if (!p || p.type === 'k') continue
      balance += p.color === color ? PIECE_VALUE[p.type] : -PIECE_VALUE[p.type]
    }
  }
  return balance
}

export interface SuccessContext {
  startFen: string
  fen: string
  player: Color
  /** Learner moves played so far, including the one just made. */
  playerMoves: number
}

/**
 * Judges the position after the learner's move and again after the opponent's reply.
 * Pure: everything it needs is in the arguments.
 */
export function checkSuccess(rule: SuccessRule, ctx: SuccessContext): Verdict {
  const chess = new Chess(ctx.fen)
  const learnerToMove = chess.turn() === ctx.player
  const outOfMoves = (max: number): Verdict => (ctx.playerMoves >= max ? 'fail' : 'pending')

  if (chess.isCheckmate()) return learnerToMove ? 'fail' : 'pass'
  if (chess.isGameOver()) return 'fail'

  switch (rule.type) {
    case 'checkmate':
      return outOfMoves(rule.params.maxMoves)

    case 'give-check':
      return chess.inCheck() && !learnerToMove ? 'pass' : outOfMoves(rule.params.maxMoves)

    case 'piece-on-square': {
      const p = chess.get(rule.params.square)
      return p?.color === ctx.player && p.type === rule.params.piece ? 'pass' : outOfMoves(rule.params.maxMoves)
    }

    case 'material-gain': {
      // A capture only counts once the opponent has had the chance to take back.
      if (!learnerToMove) return 'pending'
      const gain = materialBalance(ctx.fen, ctx.player) - materialBalance(ctx.startFen, ctx.player)
      return gain >= rule.params.amount ? 'pass' : outOfMoves(rule.params.maxMoves)
    }

    case 'survive-n-moves': {
      if (!learnerToMove) return 'pending'
      const loss = materialBalance(ctx.startFen, ctx.player) - materialBalance(ctx.fen, ctx.player)
      if (loss > rule.params.maxMaterialLoss) return 'fail'
      return ctx.playerMoves >= rule.params.moves ? 'pass' : 'pending'
    }
  }
}
