import type { Move } from '../types/dance'
import { BEATS_PER_MOVE } from './phrases'
import { pick } from './moveSelection'

export function buildShines(beats: number, shinePool: Move[]): Move[] {
  const count = Math.ceil(beats / BEATS_PER_MOVE)
  const result: Move[] = []

  for (let index = 0; index < count; index += 1) {
    const candidates = shinePool.filter(
      (move) => move.baseMove.id !== result[index - 1]?.baseMove.id,
    )
    result.push(pick(candidates.length ? candidates : shinePool))
  }

  return result
}
