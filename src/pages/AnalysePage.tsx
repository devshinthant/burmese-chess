import type { Color } from 'chess.js'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router'
import { term } from '../i18n'
import { useLang } from '../i18n/I18nProvider'
import { Rendered, T } from '../i18n/T'
import { SiteHeader } from '../components/SiteHeader'
import { button } from '../components/ui/button'
import { CARD } from '../components/ui/card'
import { Progress } from '../components/ui/progress'
import { ProgressRing } from '../components/ui/progress-ring'
import { ARROW, Board, HIGHLIGHT } from '../components/board/Board'
import { BoardNav } from '../components/board/BoardNav'
import { EvalBar } from '../components/analysis/EvalBar'
import { MoveClassDot, MoveClassLabel } from '../components/analysis/MoveClassLabel'
import { MoveList } from '../components/analysis/MoveList'
import { MoveInsight } from '../components/analysis/MoveInsight'
import { ImportPanel, SITE_LABEL } from '../components/analysis/ImportPanel'
import type { ImportedGame } from '../lib/import/types'
import { analyseGame } from '../lib/analysis/analyseGame'
import { parsePgn, positions, type ParsedGame } from '../lib/analysis/game'
import { buildReports, countByClass, type PositionEval } from '../lib/analysis/report'
import { gameAccuracy } from '../lib/analysis/accuracy'
import { SAMPLE_PGN } from '../lib/analysis/samples'
import { getEngine } from '../lib/engine/engine'
import { recordGameMistakes } from '../lib/progress'
import { mistakeConcepts } from '../lib/explain/explain'
import { gameKey } from '../lib/recommend'
import { updateSettings, useSettings, type Settings } from '../lib/settings'

type Status = 'idle' | 'loading' | 'analysing' | 'done' | 'error'

function PgnInput({ initial, onSubmit }: { initial: string; onSubmit: (pgn: string) => boolean }) {
  const [text, setText] = useState(initial)
  const [invalid, setInvalid] = useState(false)
  const submit = (pgn: string) => setInvalid(!onSubmit(pgn))
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        submit(text)
      }}
    >
      <label htmlFor="pgn" className="font-semibold text-foreground">
        <T k="analyse.pastePrompt" />
      </label>
      <p className="mt-1 text-sm text-muted-foreground">
        <T k="analyse.pasteHelp" />
      </p>
      <textarea
        id="pgn"
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          setInvalid(false)
        }}
        rows={7}
        spellCheck={false}
        placeholder="1. e4 e5 2. Nf3 Nc6 3. Bc4 …"
        aria-invalid={invalid}
        className="mt-3 w-full rounded-md border border-border bg-background p-3 font-mono text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
      />
      {invalid && (
        <p role="alert" className="mt-2 text-sm font-medium text-destructive">
          <T k="analyse.invalidPgn" />
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="submit" className={button()}>
          <T k="analyse.start" />
        </button>
        <button
          type="button"
          onClick={() => {
            setText(SAMPLE_PGN)
            submit(SAMPLE_PGN)
          }}
          className={button({ variant: 'outline' })}
        >
          <T k="analyse.loadSample" />
        </button>
      </div>
    </form>
  )
}

function Summary({ game, reports }: { game: ParsedGame; reports: ReturnType<typeof buildReports> }) {
  const { lang } = useLang()
  const sides = [
    { color: 'w' as const, name: game.headers.White },
    { color: 'b' as const, name: game.headers.Black },
  ]
  return (
    <div className="grid grid-cols-2 gap-3">
      {sides.map(({ color, name }) => {
        const counts = countByClass(reports, color)
        const accuracy = gameAccuracy(reports, color)
        return (
          <div key={color} className="rounded-lg border border-border p-3">
            <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <span className={`size-3 rounded-full ring-1 ring-zinc-400 ${color === 'w' ? 'bg-white' : 'bg-zinc-900'}`} aria-hidden="true" />
              <span className="truncate">{name && name !== '?' ? name : <Rendered t={term(color === 'w' ? 'white' : 'black', lang)} />}</span>
            </p>
            <div className="mt-3 flex flex-col items-center gap-1">
              <ProgressRing value={(accuracy ?? 0) / 100}>
                <span className="font-mono text-lg font-bold tabular-nums text-foreground">{accuracy === null ? '–' : Math.round(accuracy)}</span>
              </ProgressRing>
              <span className="text-xs text-muted-foreground">
                <T k="analyse.accuracy" />
              </span>
            </div>
            <ul className="mt-3 space-y-1 border-t border-border pt-3 text-sm">
              {(['inaccuracy', 'mistake', 'blunder'] as const).map((cls) => (
                <li key={cls} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <MoveClassDot cls={cls} />
                    <Rendered t={term(cls, lang)} />
                  </span>
                  <span className="font-mono font-semibold tabular-nums">{counts[cls]}</span>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </div>
  )
}

/** The learner's side in an imported game: the player whose name matches the saved username. */
function learnerSide(game: ImportedGame, settings: Settings): Color | null {
  const name = (game.site === 'chess.com' ? settings.chessComUsername : settings.lichessUsername).toLowerCase()
  if (!name) return null
  if (game.white.toLowerCase() === name) return 'w'
  if (game.black.toLowerCase() === name) return 'b'
  return null
}

export default function AnalysePage() {
  const location = useLocation()
  const handed = location.state as { pgn?: string; playerColor?: Color } | null
  const handedPgn = handed?.pgn
  const settings = useSettings()
  const { showNumbers } = settings

  const [game, setGame] = useState<ParsedGame | null>(null)
  const [evals, setEvals] = useState<PositionEval[]>([])
  const [status, setStatus] = useState<Status>('idle')
  const [index, setIndex] = useState(0)
  const [orientation, setOrientation] = useState<'white' | 'black'>('white')
  const [source, setSource] = useState<ImportedGame | null>(null)
  /** Whose mistakes count towards the learner's progress; null when we can't tell. */
  const [learner, setLearner] = useState<Color | null>(null)

  const start = useCallback((pgn: string, from: ImportedGame | null = null, side: Color | null = null): boolean => {
    const parsed = parsePgn(pgn)
    if (!parsed) return false
    setSource(from)
    setLearner(side ?? (from ? learnerSide(from, settings) : null))
    setGame(parsed)
    setEvals([])
    setIndex(0)
    setStatus('loading')
    return true
  }, [settings])

  // A game handed over from the Play screen is analysed straight away.
  const [handled, setHandled] = useState<string | undefined>(undefined)
  if (handedPgn && handled !== handedPgn) {
    setHandled(handedPgn)
    start(handedPgn, null, handed?.playerColor ?? null)
  }

  useEffect(() => {
    if (!game) return
    const controller = new AbortController()
    analyseGame(getEngine(), game, (i, result) => {
      setEvals((prev) => {
        const next = prev.slice()
        next[i] = result
        return next
      })
      setStatus(i === game.moves.length ? 'done' : 'analysing')
    }, { signal: controller.signal }).catch(() => setStatus('error'))
    return () => controller.abort()
  }, [game])

  const reports = useMemo(() => (game ? buildReports(game.moves, evals) : []), [game, evals])

  // Once a game is fully analysed, its mistakes feed the study recommendations (once per game).
  useEffect(() => {
    if (status !== 'done' || !game || !learner) return
    recordGameMistakes(gameKey(game.moves.map((m) => m.uci)), mistakeConcepts(reports, learner))
  }, [status, game, learner, reports])

  if (!game) {
    return (
      <div className="flex min-h-dvh flex-col">
        <SiteHeader wide />
        <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-10 sm:px-6">
          <h1 className="mb-6 text-2xl font-bold tracking-tight text-foreground md:text-3xl">
            <T k="home.analyse.title" />
          </h1>
          <ImportPanel
            onGame={(g) => start(g.pgn, g)}
            pgnInput={<PgnInput initial="" onSubmit={(pgn) => start(pgn)} />}
          />
        </main>
      </div>
    )
  }

  const fens = positions(game)
  const max = game.moves.length
  const report = index > 0 ? reports[index - 1] : undefined
  const move = index > 0 ? game.moves[index - 1] : undefined
  const squareStyles = move ? { [move.from]: HIGHLIGHT.lastMove, [move.to]: HIGHLIGHT.lastMove } : {}
  const showBest = report && report.before.bestMove && report.classification !== 'best' && report.classification !== 'good'
  const arrows = showBest
    ? [{ startSquare: report.before.bestMove!.slice(0, 2), endSquare: report.before.bestMove!.slice(2, 4), color: ARROW.best }]
    : []
  const analysed = Math.max(0, evals.filter(Boolean).length - 1)

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader wide />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-10 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,34rem)_minmax(0,1fr)]">
          <section>
            {showNumbers && (
              <div className="mb-3">
                <EvalBar evaluation={evals[index]?.evaluation} />
              </div>
            )}
            <Board id="analyse" fen={fens[index]!} orientation={orientation} squareStyles={squareStyles} arrows={arrows} />
            <BoardNav index={index} max={max} onChange={setIndex} onFlip={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))} />
          </section>

          <section className="space-y-4">
            <div className={`${CARD} p-5`}>
              {status === 'error' ? (
                <p role="alert" className="font-medium text-destructive">
                  <T k="analyse.engineError" />
                </p>
              ) : status === 'done' ? (
                <p className="text-sm font-semibold text-primary">
                  ✓ <T k="analyse.done" />
                </p>
              ) : (
                <div>
                  <p className="text-sm text-muted-foreground" aria-live="polite">
                    {status === 'loading' ? <T k="analyse.loadingEngine" /> : <T k="analyse.progress" params={{ current: analysed, total: max }} />}
                  </p>
                  <Progress value={analysed / max} className="mt-2" />
                </div>
              )}
              <div className="mt-4">
                <Summary game={game} reports={reports} />
              </div>
              {source && (
                <a href={source.url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline">
                  <T k="import.openSource" params={{ site: SITE_LABEL[source.site] }} /> ↗
                </a>
              )}
            </div>

            <div className={`${CARD} p-5`} aria-live="polite">
              {move ? (
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono text-xl font-bold text-foreground">
                      {Math.floor(move.ply / 2) + 1}
                      {move.color === 'w' ? '.' : '…'} {move.san}
                    </span>
                    {report && <MoveClassLabel cls={report.classification} />}
                  </div>
                  {report && <MoveInsight report={report} showNumbers={showNumbers} />}
                </div>
              ) : (
                <p className="text-muted-foreground">
                  <T k="analyse.startPosition" />
                </p>
              )}
            </div>

            <div className={`${CARD} p-1`}>
              <MoveList moves={game.moves} reports={reports} index={index} onSelect={setIndex} />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-foreground">
                <input type="checkbox" checked={showNumbers} onChange={(e) => updateSettings({ showNumbers: e.target.checked })} className="size-4 accent-primary" />
                <span>
                  <T k="settings.showNumbers" />
                  <span className="block text-muted-foreground">
                    <T k="settings.showNumbersHelp" />
                  </span>
                </span>
              </label>
              <button
                type="button"
                onClick={() => {
                  setGame(null)
                  setStatus('idle')
                }}
                className={button({ variant: 'outline' })}
              >
                <T k="analyse.another" />
              </button>
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}
