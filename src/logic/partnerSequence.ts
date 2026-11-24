import type { HoldState, Move } from '../types/dance'
import { canMoveToState, describeState } from './holdState'
import { BEATS_PER_MOVE } from './phrases'
import { pickMove } from './moveSelection'
import { asStatefulMove } from './statefulMove'

type PartnerSequence = { moves: Move[]; endState: HoldState }

function compatibleMoves(pool: Move[], state: HoldState): Move[] {
  return pool
    .map((move) => asStatefulMove(move, state))
    .filter((move) => canMoveToState(state, move.exitState ?? [], move))
}

function requireCandidates(candidates: Move[], state: HoldState): Move[] {
  if (candidates.length) return candidates
  throw new Error(
    `No compatible move from hold: ${describeState(state)}. ` +
    'Add a confirmed transition for this position in holdState.ts.',
  )
}

export function buildPartnerSequence(beats: number, partnerPool: Move[]): PartnerSequence {
  const phraseCount = Math.ceil(beats / BEATS_PER_MOVE)
  const moves: Move[] = []
  let state: HoldState = []
  let previous: Move | undefined
  let requiredExit: Move[] | undefined

  const forwardBasic = partnerPool.find((move) => move.baseMove.id === 'forward-basic')
  const leave = partnerPool.find((move) => move.baseMove.id === 'leave')
  if (!forwardBasic || !leave) {
    throw new Error('The move library needs Forward basic and Leave.')
  }

  // Establish the partner connection at the start of every partner section.
  const opening = asStatefulMove(forwardBasic, state)
  if (!canMoveToState(state, opening.exitState ?? [], opening)) {
    throw new Error('Forward basic cannot establish the starting hold.')
  }
  moves.push(opening)
  state = opening.exitState ?? []
  previous = opening

  // Leave the final phrase for the transition into shines. Forward basic is
  // allowed in the middle too, but only where its two-hand straight hold fits.
  const middlePool = partnerPool.filter((move) =>
    !['leave', 'flick-exit'].includes(move.baseMove.id),
  )

  while (moves.length < Math.max(1, phraseCount - 1)) {
    const resolvingExit = Boolean(requiredExit?.length)
    const source = resolvingExit ? requiredExit! : middlePool
    let candidates = compatibleMoves(source, state)

    if (!resolvingExit && previous) {
      const withoutRepeat = candidates.filter(
        (move) => move.baseMove.id !== previous?.baseMove.id,
      )
      if (withoutRepeat.length) candidates = withoutRepeat
    }

    candidates = requireCandidates(candidates, state)
    const next: Move = resolvingExit
      ? candidates[Math.floor(Math.random() * candidates.length)]
      : pickMove(candidates, previous)
    moves.push(next)
    state = next.exitState ?? []
    previous = next
    requiredExit = resolvingExit ? undefined : next.exitOptions
  }

  // Resolve a required exit before leaving partner work, if a phrase remains.
  if (requiredExit?.length && moves.length < phraseCount - 1) {
    const exits = compatibleMoves(requiredExit, state)
    if (exits.length) {
      const exit = exits[Math.floor(Math.random() * exits.length)]
      moves.push(exit)
      state = exit.exitState ?? []
      previous = exit
    }
  }

  // If an exit is still outstanding at the section boundary, do not silently
  // invent a transition. The current repertoire/section length must allow it.
  if (requiredExit?.length && moves.length >= phraseCount - 1) {
    const exits = compatibleMoves(requiredExit, state)
    if (exits.length && moves.length < phraseCount) {
      const exit = exits[Math.floor(Math.random() * exits.length)]
      moves.push(exit)
      state = exit.exitState ?? []
    }
  }

  // Fill any spare phrases with compatible moves, respecting required exits.
  while (moves.length < phraseCount - 1) {
    const source = requiredExit?.length ? requiredExit : middlePool
    const candidates = requireCandidates(compatibleMoves(source, state), state)
    const next: Move = requiredExit?.length
      ? candidates[Math.floor(Math.random() * candidates.length)]
      : pickMove(candidates, previous)
    moves.push(next)
    state = next.exitState ?? []
    previous = next
    requiredExit = requiredExit?.length ? undefined : next.exitOptions
  }

  // Leave releases the connection before the shine section.
  if (moves.length < phraseCount && phraseCount > 1) {
    const leaveMove = asStatefulMove(leave, state)
    if (canMoveToState(state, leaveMove.exitState ?? [], leaveMove)) {
      moves.push(leaveMove)
      state = leaveMove.exitState ?? []
    }
  }

  return { moves: moves.slice(0, phraseCount), endState: state }
}
