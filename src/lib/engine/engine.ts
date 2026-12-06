import type { Color } from 'chess.js'
import { Chess } from 'chess.js'
import { checkmated, DRAWN, fromUci } from '../analysis/evaluation'
import type { PositionEval } from '../analysis/report'
import { parseBestMove, parseInfo, type UciInfo } from './uci'

const ENGINE_URL = '/engine/stockfish-19-lite-single.js'

export interface SearchOptions {
  depth?: number
  movetime?: number
  /** Stockfish "Skill Level", 0–20. Lower plays weaker moves on purpose. */
  skill?: number
}

/**
 * Stockfish in a Web Worker, created on first use so the ≈1.9 MB download only
 * happens on pages that need it. Searches run one at a time, in order.
 */
class Engine {
  private worker: Worker | null = null
  private ready: Promise<void> | null = null
  private queue: Promise<unknown> = Promise.resolve()
  private listener: ((line: string) => void) | null = null
  private skill = 20

  private start(): Promise<void> {
    this.ready ??= new Promise<void>((resolve, reject) => {
      const worker = new Worker(ENGINE_URL)
      this.worker = worker
      worker.onmessage = (e: MessageEvent) => {
        if (typeof e.data === 'string') this.listener?.(e.data)
      }
      worker.onerror = (e) => {
        this.ready = null
        reject(new Error(e.message || 'engine failed to load'))
      }
      this.listener = (line) => {
        if (line === 'uciok') worker.postMessage('isready')
        if (line === 'readyok') {
          this.listener = null
          resolve()
        }
      }
      worker.postMessage('uci')
    })
    return this.ready
  }

  /** Loads the engine ahead of time (e.g. when a page opens). */
  warmUp(): Promise<void> {
    return this.start()
  }

  private run<T>(job: () => Promise<T>): Promise<T> {
    const next = this.queue.then(() => this.start()).then(job)
    this.queue = next.catch(() => undefined)
    return next
  }

  private search(fen: string, opts: SearchOptions): Promise<{ bestMove: string | null; info: UciInfo | null }> {
    return new Promise((resolve) => {
      const worker = this.worker!
      let last: UciInfo | null = null
      this.listener = (line) => {
        const info = parseInfo(line)
        if (info && info.multipv === 1) last = info
        const best = parseBestMove(line)
        if (best) {
          this.listener = null
          resolve({ bestMove: best.bestMove, info: last })
        }
      }
      const skill = opts.skill ?? 20
      if (skill !== this.skill) {
        worker.postMessage(`setoption name Skill Level value ${skill}`)
        this.skill = skill
      }
      worker.postMessage(`position fen ${fen}`)
      worker.postMessage(opts.movetime ? `go movetime ${opts.movetime}` : `go depth ${opts.depth ?? 12}`)
    })
  }

  /** Evaluates a position at full strength. Finished games are scored without searching. */
  analyse(fen: string, opts: SearchOptions = {}): Promise<PositionEval> {
    const chess = new Chess(fen)
    const side = chess.turn() as Color
    if (chess.isCheckmate()) return Promise.resolve({ evaluation: checkmated(side), bestMove: null, pv: [] })
    if (chess.isDraw() || chess.isStalemate()) return Promise.resolve({ evaluation: DRAWN, bestMove: null, pv: [] })
    return this.run(async () => {
      const { bestMove, info } = await this.search(fen, { ...opts, skill: 20 })
      return {
        evaluation: info ? fromUci(info.score, side) : DRAWN,
        bestMove,
        pv: info?.pv ?? [],
      }
    })
  }

  /** The move the engine would play at a given skill level (for playing against it). */
  bestMove(fen: string, opts: SearchOptions): Promise<string | null> {
    return this.run(async () => (await this.search(fen, opts)).bestMove)
  }

  newGame(): Promise<void> {
    return this.run(
      () =>
        new Promise<void>((resolve) => {
          this.listener = (line) => {
            if (line === 'readyok') {
              this.listener = null
              resolve()
            }
          }
          this.worker!.postMessage('ucinewgame')
          this.worker!.postMessage('isready')
        }),
    )
  }
}

let engine: Engine | null = null

export function getEngine(): Engine {
  engine ??= new Engine()
  return engine
}

export type { Engine }
