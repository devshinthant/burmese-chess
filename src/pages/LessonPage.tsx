import { Chess, type Square } from 'chess.js'
import { useRef, useState, type CSSProperties } from 'react'
import { Link, useParams } from 'react-router'
import { term } from '../i18n'
import { useLang } from '../i18n/I18nProvider'
import { Rendered, T } from '../i18n/T'
import { SiteHeader } from '../components/SiteHeader'
import { CheckIcon, LightbulbIcon } from '../components/icons'
import { button } from '../components/ui/button'
import { CARD } from '../components/ui/card'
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

  const btn = button({ variant: 'outline' })
  const primary = button()

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,34rem)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-6">
      <section className="space-y-4 lg:col-start-2">
        <div>
          <Link to={`/graph?c=${lesson.conceptId}`} className="text-sm font-medium text-primary underline-offset-4 hover:underline">
            <Rendered t={term(lesson.conceptId, lang)} />
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
            <Rendered t={localText(lesson.title, lang)} />
          </h1>
        </div>
        <p className="text-base text-muted-foreground md:text-lg">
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
            <div className="space-y-4 rounded-xl border border-primary/30 bg-primary-soft p-5">
              <p className="flex items-center gap-2 text-lg font-semibold text-primary">
                <CheckIcon className="size-5" /> <T k="lesson.passed" />
              </p>
              <div className="flex flex-wrap gap-3">
                {nextLesson && (
                  <Link to={`/lessons/${nextLesson.id}`} className={primary}>
                    <T k="lesson.next" />: <Rendered t={localText(nextLesson.title, lang)} />
                  </Link>
                )}
                <Link to="/lessons" className={btn}>
                  <T k="lesson.all" />
                </Link>
                <button type="button" className={btn} onClick={restart}>
                  <T k="lesson.restart" />
                </button>
              </div>
            </div>
          ) : (
            <div
              className={status === 'wrong' ? 'rounded-xl border border-destructive/40 bg-destructive-soft p-5' : `${CARD} p-5`}
            >
              {message && (
                <p className={`mb-2 ${status === 'wrong' ? 'font-semibold text-destructive' : 'text-foreground'}`}>
                  <Rendered t={localText(message, lang)} />
                </p>
              )}
              <p className="text-sm text-muted-foreground">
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
            <div className="space-y-3">
              {lesson.hints.slice(0, hintsShown).map((h, i) => (
                <p key={i} className="flex gap-2 rounded-lg bg-muted px-4 py-3 text-sm text-foreground">
                  <LightbulbIcon className="mt-0.5 size-4 shrink-0 text-warning" />
                  <Rendered t={localText(h, lang)} />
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
        <Link to="/lessons" className="mb-4 inline-flex h-9 items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          ← <T k="lesson.all" />
        </Link>
        {lesson ? (
          // Keyed so moving to the next lesson starts with fresh state.
          <LessonPlayer key={lesson.id} lesson={lesson} />
        ) : (
          <p className="text-lg text-foreground">
            <T k="lesson.notFound" />
          </p>
        )}
      </main>
    </div>
  )
}
