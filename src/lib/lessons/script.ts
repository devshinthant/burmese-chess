import { Chess, type Color } from 'chess.js'
import { checkSuccess } from './success'
import type { Lesson, Verdict } from './types'

export const playerColor = (lesson: Lesson): Color => (lesson.playerColor === 'white' ? 'w' : 'b')

/** Plays a UCI move on `chess`; returns false (and leaves it unchanged) if illegal. */
export function playUci(chess: Chess, uci: string): boolean {
  try {
    chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
    return true
  } catch {
    return false
  }
}

/** Is this learner move one the script accepts at this step? */
export function isExpected(lesson: Lesson, step: number, uci: string): boolean {
  const expect = lesson.opponent.script?.[step]?.expect
  return !expect || expect.includes(uci)
}

/** The scripted reply after the learner's move number `step` (0-based), if it is legal here. */
export function scriptedReply(lesson: Lesson, step: number, fen: string): string | null {
  if (lesson.opponent.mode !== 'scripted') return null
  const reply = lesson.opponent.script?.[step]?.reply
  return reply && playUci(new Chess(fen), reply) ? reply : null
}

/**
 * Replays the lesson's solution with its scripted replies, as the player would.
 * Used by the tests to prove every scripted lesson can be won as written.
 */
export function replaySolution(lesson: Lesson): { verdict: Verdict; error?: string } {
  const chess = new Chess(lesson.startFen)
  const player = playerColor(lesson)
  const judge = (playerMoves: number) => checkSuccess(lesson.success, { startFen: lesson.startFen, fen: chess.fen(), player, playerMoves })

  for (const [step, uci] of lesson.solution.entries()) {
    if (!isExpected(lesson, step, uci)) return { verdict: 'fail', error: `solution move ${uci} is not in the script's expect list` }
    if (!playUci(chess, uci)) return { verdict: 'fail', error: `solution move ${uci} is illegal` }
    let verdict = judge(step + 1)
    if (verdict !== 'pending') return { verdict, error: verdict === 'fail' ? `fails after ${uci}` : undefined }

    const reply = scriptedReply(lesson, step, chess.fen())
    if (!reply) return { verdict: 'pending', error: `no legal scripted reply after ${uci}` }
    playUci(chess, reply)
    verdict = judge(step + 1)
    if (verdict !== 'pending') return { verdict, error: verdict === 'fail' ? `fails after reply ${reply}` : undefined }
  }
  return { verdict: 'pending', error: 'solution ends before the lesson is passed' }
}
