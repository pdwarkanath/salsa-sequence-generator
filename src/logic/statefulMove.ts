import type { HoldState, Move } from '../types/dance'
import { stateFromVariation } from './holdState'

export function asStatefulMove(move: Move, entryState: HoldState): Move {
  return {
    ...move,
    entryState,
    exitState: stateFromVariation(move, entryState),
  }
}
