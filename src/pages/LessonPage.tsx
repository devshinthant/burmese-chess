import { Chess, type Square } from 'chess.js'
import { useRef, useState, type CSSProperties } from 'react'
import { Link, useParams } from 'react-router'
import { term } from '../i18n'
import { useLang } from '../i18n/I18nProvider'
import { Rendered, T } from '../i18n/T'
import { SiteHeader } from '../components/SiteHeader'
import { ARROW, Board, HIGHLIGHT } from '../components/board/Board'
import { PromotionPicker } from '../components/board/PromotionPicker'
import { useMoveInput, type MoveRequest } from '../components/board/useMoveInput'
import { toUci } from '../lib/analysis/game'
import { localText, type LocalText } from '../lib/concepts'
import { getEngine } from '../lib/engine/engine'
import { LESSON_BY_ID, type Lesson } from '../lib/lessons'
import { checkSuccess } from '../lib/lessons/success'
import { isExpected, playerColor, playUci, scriptedReply } from '../lib/lessons/script'
import { completeLesson } from '../lib/progress'

type Status = 'player' | 'opponent' | 'wrong' | 'passed'

/** Depth for the engine opponent; its strength comes from the lesson's skill level. */
const ENGINE_DEPTH = 8
const REPLY_DELAY_MS = 450
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

function LessonPlayer({ lesson }: { lesson: Lesson }) {
  const { lang } = useLang()
  const color = playerColor(lesson)
  const chess = useRef(new Chess(lesson.startFen))
  const attempt = useRef(0)
  const [fen, setFen] = useState(lesson.startFen)
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null)
  /** Position before each of the learner's moves; its length is the number of learner moves. */
  const [positions, setPositions] = useState<string[]>([])
  const [status, setStatus] = useState<Status>('player')
  const [message, setMessage] = useState<LocalText | null>(null)
  const [hintsShown, setHintsShown] = useState(0)
  const [showMove, setShowMove] = useState(false)

  const play = (uci: string) => {
    const from = uci.slice(0, 2)
    const to = uci.slice(2, 4)
    playUci(chess.current, uci)
    setFen(chess.current.fen())
    setLastMove({ from, to })
  }

  const judge = (playerMoves: number) =>
    checkSuccess(lesson.success, { startFen: lesson.startFen, fen: chess.current.fen(), player: color, playerMoves })

  const wrong = () => {
    setStatus('wrong')
    setMessage(lesson.feedback.onWrongMove)
  }

  const pass = () => {
    setStatus('passed')
    setMessage(null)
    completeLesson(lesson.id)
  }

  const onPlayerMove = async (req: MoveRequest) => {
    const id = attempt.current
    const step = positions.length
    const before = chess.current.fen()
    const move = chess.current.move(req)
    const uci = toUci(move)
    setFen(chess.current.fen())
    setLastMove({ from: move.from, to: move.to })
    setPositions([...positions, before])
    setShowMove(false)

    if (!isExpected(lesson, step, uci)) return wrong()
    let verdict = judge(step + 1)
    if (verdict === 'pass') return pass()
    if (verdict === 'fail') return wrong()

    setMessage(lesson.feedback.onGoodMove)
    setStatus('opponent')
    const scripted = scriptedReply(lesson, step, chess.current.fen())
    const [reply] = await Promise.all([
      scripted ?? getEngine().bestMove(chess.current.fen(), { skill: lesson.opponent.skill, depth: ENGINE_DEPTH }),
      sleep(REPLY_DELAY_MS),
    ])
    if (id !== attempt.current || !reply) return
    play(reply)

    verdict = judge(step + 1)
    if (verdict === 'pass') return pass()
    if (verdict === 'fail') return wrong()
    setStatus('player')
  }

  const input = useMoveInput({ fen, side: status === 'player' ? color : null, onMove: (m) => void onPlayerMove(m) })

  const resetTo = (position: string, remaining: string[]) => {
    attempt.current++
    chess.current = new Chess(position)
    setFen(position)
    setLastMove(null)
    setPositions(remaining)
    setStatus('player')
    setMessage(null)
    setShowMove(false)
  }
  const tryAgain = () => resetTo(positions.at(-1) ?? lesson.startFen, positions.slice(0, -1))
  const restart = () => {
    resetTo(lesson.startFen, [])
    setHintsShown(0)
  }

  const step = positions.length
  const solutionMove = lesson.solution[step]
  const arrowMove = showMove && solutionMove && playUci(new Chess(fen), solutionMove) ? solutionMove : null
  const goal = lesson.success.type === 'piece-on-square' ? lesson.success.params.square : null

  const squareStyles: Record<string, CSSProperties> = {
    ...(goal ? { [goal]: HIGHLIGHT.goal } : {}),
    ...(lastMove ? { [lastMove.from]: HIGHLIGHT.lastMove, [lastMove.to]: HIGHLIGHT.lastMove } : {}),
    ...input.squareStyles,
  }
  const arrows = arrowMove ? [{ startSquare: arrowMove.slice(0, 2) as Square, endSquare: arrowMove.slice(2, 4) as Square, color: ARROW.hint }] : []
  const nextLesson = lesson.next.map((id) => LESSON_BY_ID.get(id)).find((l) => l)

  const btn = 'min-h-12 rounded-full px-5 ring-1 ring-gold-soft bg-paper text-ink hover:bg-paper-deep disabled:opacity-40'
  const primary = 'inline-flex min-h-12 items-center rounded-full bg-lacquer px-6 font-bold text-paper hover:bg-lacquer-deep'

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,34rem)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-6">
      <section className="space-y-4 lg:col-start-2">
        <div>
          <Link to={`/graph?c=${lesson.conceptId}`} className="text-sm font-bold text-jade underline-offset-4 hover:underline">
            <Rendered t={term(lesson.conceptId, lang)} />
          </Link>
          <h1 className="text-2xl font-bold text-ink md:text-3xl">
            <Rendered t={localText(lesson.title, lang)} />
          </h1>
        </div>
        <p className="rounded-2xl bg-white/80 p-4 text-lg text-ink shadow-sm ring-1 ring-gold-soft md:p-5">
          <Rendered t={localText(lesson.instructions, lang)} />
        </p>
      </section>

      <section className="relative lg:col-start-1 lg:row-span-2 lg:row-start-1">
        <Board
          id={`lesson-${lesson.id}`}
          fen={fen}
          orientation={color === 'w' ? 'white' : 'black'}
          squareStyles={squareStyles}
          arrows={arrows}
          onMove={input.onDrop}
          onSquareClick={input.onSquareClick}
          canDrag={input.canDrag}
        />
        {input.promotion && <PromotionPicker color={color} onChoose={input.choosePromotion} onCancel={input.cancelPromotion} />}
      </section>

      <section className="space-y-4 lg:col-start-2">
        <div aria-live="polite" className="space-y-4">
          {status === 'passed' ? (
            <div className="space-y-3 rounded-2xl border-l-8 border-jade bg-white p-4 shadow-md md:p-5">
              <p className="text-xl font-bold text-jade">
                🎉 <T k="lesson.passed" />
              </p>
              <div className="flex flex-wrap gap-3">
                {nextLesson && (
                  <Link to={`/lessons/${nextLesson.id}`} className={primary}>
                    <T k="lesson.next" />: <Rendered t={localText(nextLesson.title, lang)} />
                  </Link>
                )}
                <Link to="/lessons" className={`${btn} inline-flex items-center`}>
                  <T k="lesson.all" />
                </Link>
                <button type="button" className={btn} onClick={restart}>
                  <T k="lesson.restart" />
                </button>
              </div>
            </div>
          ) : (
            <div
              className={`rounded-2xl bg-white/80 p-4 shadow-sm ring-1 md:p-5 ${status === 'wrong' ? 'border-l-8 border-lacquer ring-lacquer/30' : 'ring-gold-soft'}`}
            >
              {message && (
                <p className={`mb-2 text-lg ${status === 'wrong' ? 'font-bold text-lacquer' : 'text-ink'}`}>
                  <Rendered t={localText(message, lang)} />
                </p>
              )}
              <p className="text-ink-soft">
                {status === 'opponent' ? <T k="lesson.opponentThinking" /> : status === 'player' ? <T k="lesson.yourMove" /> : null}
              </p>
              {status === 'wrong' && (
                <button type="button" onClick={tryAgain} className={`${primary} mt-2`}>
                  <T k="lesson.tryAgain" />
                </button>
              )}
            </div>
          )}

          {status !== 'passed' && (
            <div className="space-y-3 rounded-2xl bg-white/60 p-4 ring-1 ring-gold-soft md:p-5">
              {lesson.hints.slice(0, hintsShown).map((h, i) => (
                <p key={i} className="text-ink">
                  💡 <Rendered t={localText(h, lang)} />
                </p>
              ))}
              <div className="flex flex-wrap gap-2">
                {hintsShown < lesson.hints.length ? (
                  <button type="button" className={btn} onClick={() => setHintsShown(hintsShown + 1)}>
                    <T k="lesson.hint" />
                  </button>
                ) : (
                  <button type="button" className={btn} disabled={status !== 'player' || !solutionMove || showMove} onClick={() => setShowMove(true)}>
                    <T k="lesson.showMove" />
                  </button>
                )}
                <button type="button" className={btn} onClick={restart} disabled={positions.length === 0}>
                  <T k="lesson.restart" />
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

export default function LessonPage() {
  const { id = '' } = useParams()
  const lesson = LESSON_BY_ID.get(id)
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader wide />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-10 sm:px-6 lg:px-8">
        <Link to="/lessons" className="mb-3 inline-flex min-h-10 items-center text-ink-soft hover:text-lacquer">
          ← <T k="lesson.all" />
        </Link>
        {lesson ? (
          // Keyed so moving to the next lesson starts with fresh state.
          <LessonPlayer key={lesson.id} lesson={lesson} />
        ) : (
          <p className="text-lg text-ink">
            <T k="lesson.notFound" />
          </p>
        )}
      </main>
    </div>
  )
}
