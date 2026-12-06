import type { Engine } from '../engine/engine'
import { positions, type ParsedGame } from './game'
import type { PositionEval } from './report'

export const DEFAULT_DEPTH = 12

const cache = new Map<string, PositionEval>()

/**
 * Evaluates every position of a game in order, reporting each as it arrives so the
 * screen can fill in move by move. Results are cached per position and depth.
 */
export async function analyseGame(
  engine: Engine,
  game: ParsedGame,
  onPosition: (index: number, result: PositionEval) => void,
  opts: { depth?: number; signal?: AbortSignal } = {},
): Promise<void> {
  const depth = opts.depth ?? DEFAULT_DEPTH
  const list = positions(game)
  for (let i = 0; i < list.length; i++) {
    if (opts.signal?.aborted) return
    const key = `${depth}|${list[i]}`
    let result = cache.get(key)
    if (!result) {
      result = await engine.analyse(list[i]!, { depth })
      cache.set(key, result)
    }
    if (opts.signal?.aborted) return
    onPosition(i, result)
  }
}
