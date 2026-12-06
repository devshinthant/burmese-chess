import { Chess, DEFAULT_POSITION, type Color, type Move } from 'chess.js'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { term, translate } from '../i18n'
import { useLang } from '../i18n/I18nProvider'
import { Rendered, T } from '../i18n/T'
import { SiteHeader } from '../components/SiteHeader'
import { LightbulbIcon } from '../components/icons'
import { button } from '../components/ui/button'
import { CARD } from '../components/ui/card'
import { ExplanationView } from '../components/analysis/ExplanationView'
import { ARROW, Board, HIGHLIGHT } from '../components/board/Board'
import { PromotionPicker } from '../components/board/PromotionPicker'
import { useMoveInput, type MoveRequest } from '../components/board/useMoveInput'
import { centipawnLoss, DEFAULT_THRESHOLDS } from '../lib/analysis/classify'
import { toUci } from '../lib/analysis/game'
import { getEngine } from '../lib/engine/engine'
import { explainMove, type Explanation } from '../lib/explain/explain'
import { renderMessage } from '../lib/explain/render'
import { chooseHint, type Hint } from '../lib/play/hint'
import { engineSettings, LEVELS, type Level } from '../lib/play/levels'
import { recordMistake } from '../lib/progress'

type Phase = 'setup' | 'playing' | 'over'
type Status = 'player' | 'engine' | 'checking'
type Result = 'won' | 'lost' | 'drawn'

const CHECK_DEPTH = 10
const HINT_DEPTH = 12
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

function Setup({ onStart }: { onStart: (color: Color, level: Level, warn: boolean) => void }) {
  const { lang } = useLang()
  const [color, setColor] = useState<'w' | 'b' | 'random'>('w')
  const [level, setLevel] = useState<Level>(1)
  const [warn, setWarn] = useState(true)
  const choice = (active: boolean) =>
    `h-10 flex-1 rounded-md px-3 text-sm font-medium transition-colors ${active ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'}`

  return (
    <div className={`${CARD} mx-auto max-w-lg space-y-6 p-6`}>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-foreground">
          <T k="play.yourColor" />
        </legend>
        <div className="flex gap-1 rounded-lg bg-muted p-1">
          <button type="button" className={choice(color === 'w')} onClick={() => setColor('w')}>
            <Rendered t={term('white', lang)} />
          </button>
          <button type="button" className={choice(color === 'b')} onClick={() => setColor('b')}>
            <Rendered t={term('black', lang)} />
          </button>
          <button type="button" className={choice(color === 'random')} onClick={() => setColor('random')}>
            <T k="play.random" />
          </button>
        </div>
      </fieldset>
      <div>
        <label htmlFor="level" className="text-sm font-semibold text-foreground">
          <T k="play.level" params={{ level }} />
        </label>
        <input
          id="level"
          type="range"
          min={1}
          max={LEVELS.length}
          value={level}
          onChange={(e) => setLevel(Number(e.target.value) as Level)}
          className="mt-3 w-full accent-primary"
        />
        <p className="mt-1 text-sm text-muted-foreground">
          <T k="play.levelHelp" />
        </p>
      </div>
      <label className="flex cursor-pointer items-start gap-3">
        <input type="checkbox" checked={warn} onChange={(e) => setWarn(e.target.checked)} className="mt-0.5 size-4 accent-primary" />
        <span>
          <span className="text-sm font-semibold text-foreground">
            <T k="play.warnBlunders" />
          </span>
          <span className="block text-sm text-muted-foreground">
            <T k="play.warnBlundersHelp" />
          </span>
        </span>
      </label>
      <button
        type="button"
        onClick={() => onStart(color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : color, level, warn)}
        className={`${button({ size: 'lg' })} w-full`}
      >
        {translate('play.start', lang).text}
      </button>
    </div>
  )
}

export default function PlayPage() {
  const { lang } = useLang()
  const navigate = useNavigate()
  const engine = getEngine()

  const chess = useRef(new Chess())
  const gameId = useRef(0)
  const [phase, setPhase] = useState<Phase>('setup')
  const [color, setColor] = useState<Color>('w')
  const [level, setLevel] = useState<Level>(1)
  const [warn, setWarn] = useState(true)
  const [fen, setFen] = useState(DEFAULT_POSITION)
  const [history, setHistory] = useState<Move[]>([])
  const [status, setStatus] = useState<Status>('player')
  const [result, setResult] = useState<Result | null>(null)
  const [hint, setHint] = useState<{ hint: Hint; best: string | null; revealed: boolean } | null>(null)
  const [warning, setWarning] = useState<Explanation | null>(null)

  useEffect(() => {
    // Start the ≈1.9 MB engine download as soon as the page opens.
    engine.warmUp().catch(() => undefined)
  }, [engine])

  const sync = () => {
    setFen(chess.current.fen())
    setHistory(chess.current.history({ verbose: true }))
  }

  const end = (r: Result) => {
    const playerWon = r === 'won'
    const whiteWon = color === 'w' ? playerWon : r === 'lost'
    chess.current.setHeader('Result', r === 'drawn' ? '1/2-1/2' : whiteWon ? '1-0' : '0-1')
    setResult(r)
    setPhase('over')
  }

  const finishIfOver = (): boolean => {
    const c = chess.current
    if (!c.isGameOver()) return false
    end(c.isCheckmate() ? (c.turn() === color ? 'lost' : 'won') : 'drawn')
    return true
  }

  const engineMove = async () => {
    const id = gameId.current
    setStatus('engine')
    const { skill, depth } = engineSettings(level)
    const [uci] = await Promise.all([engine.bestMove(chess.current.fen(), { skill, depth }), sleep(400)])
    if (id !== gameId.current || !uci) return
    chess.current.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
    sync()
    if (!finishIfOver()) setStatus('player')
  }

  const start = (c: Color, l: Level, w: boolean) => {
    gameId.current++
    chess.current = new Chess()
    chess.current.setHeader('White', c === 'w' ? translate('play.you', lang).text : translate('play.computer', lang, { level: l }).text)
    chess.current.setHeader('Black', c === 'b' ? translate('play.you', lang).text : translate('play.computer', lang, { level: l }).text)
    setColor(c)
    setLevel(l)
    setWarn(w)
    setResult(null)
    setHint(null)
    setWarning(null)
    setPhase('playing')
    sync()
    setStatus('player')
    void engine.newGame().then(() => {
      if (c === 'b') void engineMove()
    })
  }

  const onPlayerMove = async (req: MoveRequest) => {
    const id = gameId.current
    const before = chess.current.fen()
    const move = chess.current.move(req)
    sync()
    setHint(null)
    if (finishIfOver()) return
    if (warn) {
      setStatus('checking')
      const b = await engine.analyse(before, { depth: CHECK_DEPTH })
      const a = await engine.analyse(move.after, { depth: CHECK_DEPTH })
      if (id !== gameId.current) return
      const uci = toUci(move)
      if (b.bestMove !== uci && centipawnLoss(b.evaluation, a.evaluation, color) >= DEFAULT_THRESHOLDS.blunder) {
        const explanation = explainMove({
          classification: 'blunder',
          fenBefore: before,
          uci,
          bestMove: b.bestMove,
          reply: a.bestMove,
          line: a.pv,
          after: a.evaluation,
        })
        explanation.conceptIds.forEach(recordMistake)
        setWarning(explanation)
        setStatus('player')
        return
      }
    }
    void engineMove()
  }

  const input = useMoveInput({ fen, side: phase === 'playing' && status === 'player' && !warning ? color : null, onMove: (m) => void onPlayerMove(m) })

  const takeBack = () => {
    // Back to the player's previous turn. During a blunder warning only the player's move is on the
    // board; otherwise undo the engine's reply too.
    const c = chess.current
    if (c.turn() !== color) c.undo()
    else if (c.history().length >= 2) {
      c.undo()
      c.undo()
    } else return
    gameId.current++
    setWarning(null)
    setHint(null)
    setStatus('player')
    sync()
  }

  const askHint = async () => {
    if (hint) return setHint({ ...hint, revealed: true })
    const position = chess.current.fen()
    const r = await engine.analyse(position, { depth: HINT_DEPTH })
    if (chess.current.fen() !== position) return
    setHint({ hint: chooseHint(position, r.bestMove), best: r.bestMove, revealed: false })
  }

  const last = history[history.length - 1]
  const squareStyles = { ...(last ? { [last.from]: HIGHLIGHT.lastMove, [last.to]: HIGHLIGHT.lastMove } : {}), ...input.squareStyles }
  const arrows = hint?.revealed && hint.best ? [{ startSquare: hint.best.slice(0, 2), endSquare: hint.best.slice(2, 4), color: ARROW.hint }] : []
  const btn = button({ variant: 'outline' })

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader wide />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-10 sm:px-6 lg:px-8">
        <h1 className="mb-6 text-2xl font-bold tracking-tight text-foreground md:text-3xl">
          <T k="play.title" />
        </h1>
        {phase === 'setup' ? (
          <Setup onStart={start} />
        ) : (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,34rem)_minmax(0,1fr)]">
            <section className="relative">
              <Board
                id="play"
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

            <section className="space-y-4">
              <div className={`${CARD} p-5`} aria-live="polite">
                {phase === 'over' && result ? (
                  <div className="space-y-3">
                    <p className={`text-lg font-semibold ${result === 'won' ? 'text-primary' : result === 'lost' ? 'text-destructive' : 'text-foreground'}`}>
                      <T k={result === 'won' ? 'play.won' : result === 'lost' ? 'play.lost' : 'play.drawn'} />
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => navigate('/analyse', { state: { pgn: chess.current.pgn(), playerColor: color } })}
                        className={button()}
                      >
                        <T k="play.review" />
                      </button>
                      <button type="button" className={btn} onClick={() => setPhase('setup')}>
                        <T k="play.newGame" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm font-medium text-foreground">
                    <T k={status === 'engine' ? 'play.thinking' : status === 'checking' ? 'play.checking' : 'play.yourMove'} />
                  </p>
                )}
              </div>

              {warning && (
                <div role="alertdialog" aria-labelledby="warning-title" className="rounded-xl border border-destructive/40 bg-destructive-soft p-5">
                  <h2 id="warning-title" className="mb-2 font-semibold text-destructive">
                    <T k="play.warning.title" />
                  </h2>
                  <ExplanationView explanation={warning} />
                  <div className="mt-4 flex flex-wrap gap-3">
                    <button type="button" onClick={takeBack} className={button()}>
                      <T k="play.warning.takeBack" />
                    </button>
                    <button
                      type="button"
                      className={btn}
                      onClick={() => {
                        setWarning(null)
                        void engineMove()
                      }}
                    >
                      <T k="play.warning.playAnyway" />
                    </button>
                  </div>
                </div>
              )}

              {phase === 'playing' && !warning && (
                <div className={`${CARD} p-5`}>
                  {hint && (
                    <div className="mb-3 space-y-2">
                      <p className="flex gap-2 rounded-lg bg-muted px-4 py-3 text-sm text-foreground">
                        <LightbulbIcon className="mt-0.5 size-4 shrink-0 text-warning" />
                        <Rendered t={renderMessage(hint.hint.idea, lang)} />
                      </p>
                      {hint.hint.conceptIds.length > 0 && (
                        <div className="flex flex-wrap gap-2 text-sm">
                          {hint.hint.conceptIds.map((id) => (
                            <Link key={id} to={`/graph?c=${id}`} className="inline-flex h-8 items-center rounded-md border border-border px-2.5 text-xs font-medium hover:bg-muted">
                              <Rendered t={term(id, lang)} />
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className={btn} disabled={status !== 'player' || hint?.revealed} onClick={() => void askHint()}>
                      {hint ? <T k="play.showMove" /> : <T k="play.hint" />}
                    </button>
                    <button type="button" className={btn} disabled={status !== 'player' || history.length < 2} onClick={takeBack}>
                      <T k="play.takeback" />
                    </button>
                    <button
                      type="button"
                      className={btn}
                      onClick={() => {
                        gameId.current++
                        end('lost')
                      }}
                    >
                      <T k="play.resign" />
                    </button>
                  </div>
                </div>
              )}

              {history.length > 0 && (
                <ol className={`${CARD} flex flex-wrap gap-x-3 gap-y-1 p-4 font-mono text-sm text-foreground`}>
                  {history.map((m, i) => (
                    <li key={i}>
                      {i % 2 === 0 && <span className="text-muted-foreground">{i / 2 + 1}. </span>}
                      {m.san}
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  )
}
