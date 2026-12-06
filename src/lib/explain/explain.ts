import type { Color } from 'chess.js'
import type { MoveReport } from '../analysis/report'
import type { MessageKey, TermId } from '../../i18n'
import type { MoveClass } from '../analysis/classify'
import type { Evaluation } from '../analysis/evaluation'
import { PIECE_TERM } from '../chess/pieces'
import { Chess } from 'chess.js'
import { detectMove, has, hangingPieces, type DetectedMove, type Feature, type PieceRef } from '../detectors'

/** A parameter: plain text (SAN, squares) or a glossary term, translated when shown. */
export type Param = string | number | { term: TermId }

export interface Message {
  key: MessageKey
  params?: Record<string, Param>
}

export interface Explanation {
  short: Message
  detailed: Message[]
  conceptIds: TermId[]
}

export interface ExplainInput {
  classification: MoveClass
  fenBefore: string
  /** The move played, in UCI. */
  uci: string
  /** Engine's best move in the position before (UCI). */
  bestMove: string | null
  /** Engine's best reply for the opponent after the move (UCI). */
  reply: string | null
  /** Engine's expected line after the move, UCI, starting with `reply`. */
  line: string[]
  after: Evaluation
}

const piece = (p: PieceRef): Param => ({ term: PIECE_TERM[p.type] })

/** SAN of a UCI line from a position, stopping at the first illegal move. */
function lineToSan(fen: string, uciLine: string[], max = 4): string {
  const out: string[] = []
  let current = fen
  for (const uci of uciLine.slice(0, max)) {
    const d = detectMove(current, uci)
    if (!d) break
    out.push(d.san)
    current = d.fenAfter
  }
  return out.join(' ')
}

class Builder {
  short: Message | null = null
  detailed: Message[] = []
  concepts = new Set<TermId>()

  say(key: MessageKey, params?: Record<string, Param>, ...concepts: TermId[]) {
    const m = { key, params }
    if (!this.short) this.short = m
    else this.detailed.push(m)
    concepts.forEach((c) => this.concepts.add(c))
    return this
  }

  detail(key: MessageKey, params?: Record<string, Param>, ...concepts: TermId[]) {
    this.detailed.push({ key, params })
    concepts.forEach((c) => this.concepts.add(c))
    return this
  }

  build(fallback: Message): Explanation {
    const short = this.short ?? fallback
    return { short, detailed: this.detailed, conceptIds: [...this.concepts] }
  }
}

/** After the reply, which of our other pieces are now attacked and can be won. */
function alsoAttacked(b: Builder, reply: DetectedMove, mover: 'w' | 'b') {
  const next = hangingPieces(new Chess(reply.fenAfter), mover)[0]
  if (next) b.detail('explain.detail.alsoAttacked', { piece: piece(next.piece), square: next.piece.square }, 'threat')
}

/** What the opponent's best reply does to us (the refutation of a bad move). */
function explainRefutation(b: Builder, reply: DetectedMove, mover: 'w' | 'b', after: Evaluation): boolean {
  const f = reply.features
  const mate = has(f, 'checkmate')
  if (mate) {
    if (mate.backRank) b.say('explain.allowsBackRankMate', { reply: reply.san }, 'checkmate', 'back-rank-mate').detail('explain.detail.backRank')
    else b.say('explain.allowsMate', { reply: reply.san }, 'checkmate')
    return true
  }
  const opponentMates = after.mate !== null && (mover === 'w' ? after.mate < 0 : after.mate > 0)
  if (opponentMates) {
    b.say('explain.allowsForcedMate', undefined, 'checkmate')
    return true
  }
  const fork = has(f, 'fork')
  if (fork && fork.targets.length >= 2) {
    b.say('explain.allowsFork', { reply: reply.san, target1: piece(fork.targets[0]!), target2: piece(fork.targets[1]!) }, 'fork')
    return true
  }
  const capture = has(f, 'capture')
  if (capture?.free) {
    b.say('explain.hangsPiece', { piece: piece(capture.captured), square: capture.captured.square, reply: reply.san }, 'hanging-piece')
    alsoAttacked(b, reply, mover)
    return true
  }
  const pin = has(f, 'pin')
  if (pin) {
    b.say('explain.allowsPin', { reply: reply.san, pinned: piece(pin.pinned), behind: piece(pin.behind) }, 'pin')
    return true
  }
  if (capture) {
    b.say('explain.losesMaterial', { reply: reply.san }, 'material')
    return true
  }
  return false
}

/** What the engine's best move would have achieved (a missed chance). */
function explainMissed(b: Builder, best: DetectedMove): boolean {
  const f = best.features
  if (has(f, 'checkmate')) {
    b.say('explain.missedMate', { best: best.san }, 'checkmate')
    return true
  }
  const fork = has(f, 'fork')
  if (fork) {
    b.say('explain.missedFork', { best: best.san, target1: piece(fork.targets[0]!), target2: piece(fork.targets[1]!) }, 'fork')
    return true
  }
  const capture = has(f, 'capture')
  if (capture?.free) {
    b.say('explain.missedFreePiece', { best: best.san, piece: piece(capture.captured) }, 'hanging-piece')
    return true
  }
  const pin = has(f, 'pin')
  if (pin) {
    b.say('explain.missedPin', { best: best.san, pinned: piece(pin.pinned), behind: piece(pin.behind) }, 'pin')
    return true
  }
  return false
}

/** Praise for what a good move does. */
function explainGood(b: Builder, f: Feature[]): void {
  if (has(f, 'checkmate')) b.say('explain.deliversMate', undefined, 'checkmate')
  const fork = has(f, 'fork')
  if (fork) b.say('explain.goodFork', { piece: piece(fork.attacker), target1: piece(fork.targets[0]!), target2: piece(fork.targets[1]!) }, 'fork')
  const capture = has(f, 'capture')
  if (capture?.free) b.say('explain.winsPiece', { piece: piece(capture.captured) }, 'hanging-piece')
  const pin = has(f, 'pin')
  if (pin) b.say('explain.goodPin', { pinned: piece(pin.pinned), behind: piece(pin.behind) }, 'pin')
  const threat = has(f, 'mate-threat')
  if (threat && !has(f, 'checkmate')) b.say('explain.threatensMate', { threat: threat.san }, 'threat', 'checkmate')
  if (has(f, 'castles')) b.say('explain.castles', undefined, 'castling', 'king-safety')
  if (has(f, 'check') && !has(f, 'checkmate')) b.say('explain.check', undefined, 'check')
  if (has(f, 'develops')) b.say('explain.develops', undefined, 'development')
  if (has(f, 'controls-center')) b.say('explain.center', undefined, 'center-control')
}

/** Notes about long-term weaknesses the move creates (shown in detail). */
function explainWeaknesses(b: Builder, f: Feature[]): void {
  if (has(f, 'weakens-pawn-shield')) b.detail('explain.detail.weakensShield', undefined, 'pawn-shield', 'king-safety')
  if (has(f, 'loses-castling')) b.detail('explain.detail.losesCastling', undefined, 'castling', 'king-safety')
  if (has(f, 'early-queen')) b.detail('explain.detail.earlyQueen', undefined, 'development')
}

/** Positional notes (open files, pawn structure, outposts) are added by a separate module. */
type Extra = (b: { detail: Builder['detail']; say: Builder['say'] }, played: Feature[], cls: MoveClass) => void
const extras: Extra[] = []
export function registerExplainer(e: Extra): void {
  extras.push(e)
}

/**
 * Builds an explanation from the classification, the engine's moves and the features
 * our detectors find in them. Nothing is said that is not backed by one of those.
 */
export function explainMove(input: ExplainInput): Explanation {
  const played = detectMove(input.fenBefore, input.uci)
  if (!played) return { short: { key: 'explain.good' }, detailed: [], conceptIds: [] }
  const mover = played.move.color
  const best = input.bestMove && input.bestMove !== input.uci ? detectMove(input.fenBefore, input.bestMove) : null
  const reply = input.reply ? detectMove(played.fenAfter, input.reply) : null
  const b = new Builder()
  const bestSan = best?.san ?? ''

  switch (input.classification) {
    case 'blunder':
    case 'mistake': {
      const refuted = reply ? explainRefutation(b, reply, mover, input.after) : false
      if (!refuted && !(best && explainMissed(b, best))) b.say('explain.worse', { best: bestSan })
      else if (refuted && best) {
        // Also say what was better, and why if we can tell.
        const sub = new Builder()
        if (explainMissed(sub, best)) b.detail(sub.short!.key, sub.short!.params, ...sub.concepts)
        else b.detail('explain.detail.bestWas', { best: bestSan })
      }
      explainWeaknesses(b, played.features)
      if (reply && input.line.length > 1) b.detail('explain.detail.line', { line: lineToSan(played.fenAfter, input.line) })
      break
    }
    case 'inaccuracy': {
      b.say('explain.inaccuracy', { best: bestSan })
      if (best) {
        const sub = new Builder()
        if (explainMissed(sub, best)) b.detail(sub.short!.key, sub.short!.params, ...sub.concepts)
      }
      explainWeaknesses(b, played.features)
      break
    }
    default: {
      explainGood(b, played.features)
      explainWeaknesses(b, played.features)
    }
  }
  extras.forEach((e) => e(b, played.features, input.classification))
  return b.build({ key: input.classification === 'best' ? 'explain.best' : 'explain.good' })
}

/** Explanation of one analysed move of a game. */
export function explainReport(report: MoveReport): Explanation {
  return explainMove({
    classification: report.classification,
    fenBefore: report.move.fenBefore,
    uci: report.move.uci,
    bestMove: report.before.bestMove,
    reply: report.after.bestMove,
    line: report.after.pv,
    after: report.after.evaluation,
  })
}

/** Concepts behind one side's critical moves (mistakes and blunders), one entry per move and concept. */
export function mistakeConcepts(reports: MoveReport[], color: Color): string[] {
  return reports.filter((r) => r.critical && r.move.color === color).flatMap((r) => [...new Set(explainReport(r).conceptIds)])
}
