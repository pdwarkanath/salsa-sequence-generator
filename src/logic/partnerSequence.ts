import type { HoldState, Move } from '../types/dance'
import { canMoveToState, describeState, isCrossHoldState } from './holdState'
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

function sameCrossConnection(a: HoldState, b: HoldState): boolean {
  return isCrossHoldState(a) && isCrossHoldState(b) &&
    a[0].leaderHand === b[0].leaderHand &&
    a[0].followerHand === b[0].followerHand
}

function updateCrossHoldCount(
  previousState: HoldState,
  nextState: HoldState,
  currentCount: number,
): number {
  if (!isCrossHoldState(nextState)) return 0
  return sameCrossConnection(previousState, nextState) ? currentCount + 1 : 1
}

export function buildPartnerSequence(beats: number, partnerPool: Move[]): PartnerSequence {
  const phraseCount = Math.ceil(beats / BEATS_PER_MOVE)
  const moves: Move[] = []
  let state: HoldState = []
  let previous: Move | undefined
  let requiredExit: Move[] | undefined
  let requiredCumbiaCount = 0
  let crossHoldMoveCount = 0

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
    !['leave', 'flick-exit', 'cumbia'].includes(move.baseMove.id),
  )
  const cumbia = partnerPool.find((move) => move.baseMove.id === 'cumbia')

  while (moves.length < Math.max(1, phraseCount - 1)) {
    const resolvingExit = Boolean(requiredExit?.length)
    const resolvingCumbia = requiredCumbiaCount > 0
    const source = resolvingExit
      ? requiredExit!
      : resolvingCumbia
        ? (cumbia ? [cumbia] : [])
        : middlePool
    let candidates = compatibleMoves(source, state)

    // A cross hold may be continued, but never by changing its exact hand
    // pairing. Once three moves have been danced in that same cross hold,
    // only a move that leaves the cross hold (Comb or Sombrero) is permitted.
    if (!resolvingExit && crossHoldMoveCount >= 3) {
      candidates = candidates.filter((move) => !isCrossHoldState(move.exitState ?? []))
    }

    // If a cross hold would leave too little room for both recovery and Leave,
    // don't select a move that continues/enters that cross hold.
    const slotsAfterThisMove = phraseCount - (moves.length + 1)
    if (!resolvingExit && !resolvingCumbia && slotsAfterThisMove < 2) {
      candidates = candidates.filter((move) =>
        !isCrossHoldState(move.exitState ?? []) && !move.exitOptions?.length,
      )
    }

    // Present must be followed by at least one Cumbia, so only offer it when
    // there is room for the Cumbia and the final Leave move.
    if (!resolvingExit && !resolvingCumbia && slotsAfterThisMove < 2) {
      candidates = candidates.filter((move) => move.baseMove.id !== 'present')
    }

    if (!resolvingExit && !resolvingCumbia && previous) {
      const withoutRepeat = candidates.filter(
        (move) => move.baseMove.id !== previous?.baseMove.id,
      )
      if (withoutRepeat.length) candidates = withoutRepeat
    }

    // Near the end of a partner section, there may be no optional move that
    // both fits the current hold and leaves enough room for its own mandatory
    // exit before Leave. In that case, finish the section from the current
    // connected hold instead of failing generation. Never skip a genuinely
    // required turn/Flick exit or a pending Cumbia.
    if (!candidates.length && !resolvingExit && !resolvingCumbia) {
      break
    }

    candidates = requireCandidates(candidates, state)
    const next: Move = resolvingExit || resolvingCumbia
      ? candidates[Math.floor(Math.random() * candidates.length)]
      : pickMove(candidates, previous)

    // Pick a run of 1–3 Cumbias after Present, bounded by the phrases still
    // available before the reserved Leave move.
    if (next.baseMove.id === 'present') {
      const cumbiaSlotsAvailable = Math.max(1, slotsAfterThisMove - 1)
      requiredCumbiaCount = 1 + Math.floor(Math.random() * Math.min(3, cumbiaSlotsAvailable))
    } else if (next.baseMove.id === 'cumbia') {
      requiredCumbiaCount -= 1
    }

    const previousState = state
    moves.push(next)
    state = next.exitState ?? []
    crossHoldMoveCount = updateCrossHoldCount(previousState, state, crossHoldMoveCount)
    previous = next

    // Comb or Sombrero is an optional recovery while the cross-hold limit has not been
    // reached. Other move exits (notably two-hand turn exits) remain mandatory.
    requiredExit = resolvingExit || resolvingCumbia || isCrossHoldState(state)
      ? undefined
      : next.exitOptions
  }

  // If the section has room, recover from a cross hold before leaving partner
  // work. Comb and Sombrero are interchangeable state exits here; their
  // choreography is intentionally outside the generator's model.
  if (isCrossHoldState(state) && moves.length < phraseCount - 1) {
    const recoveryCandidates = compatibleMoves(
      middlePool.filter((move) =>
        ['comb', 'sombrero'].includes(move.baseMove.id),
      ),
      state,
    )
    if (recoveryCandidates.length) {
      const recovery = recoveryCandidates[Math.floor(Math.random() * recoveryCandidates.length)]
      moves.push(recovery)
      state = recovery.exitState ?? []
      crossHoldMoveCount = 0
      previous = recovery
    }
  }

  // Resolve a mandatory two-hand exit before leaving partner work, if a phrase remains.
  if (requiredExit?.length && moves.length < phraseCount - 1) {
    const exits = compatibleMoves(requiredExit, state)
    if (exits.length) {
      const exit = exits[Math.floor(Math.random() * exits.length)]
      moves.push(exit)
      state = exit.exitState ?? []
      crossHoldMoveCount = updateCrossHoldCount([], state, crossHoldMoveCount)
      previous = exit
      requiredExit = undefined
    }
  }

  // Leave releases the connection before the shine section. If a cross hold
  // remains and no recovery slot exists, don't silently treat it as straight.
  if (moves.length < phraseCount && phraseCount > 1) {
    const leaveMove = asStatefulMove(leave, state)
    if (canMoveToState(state, leaveMove.exitState ?? [], leaveMove)) {
      moves.push(leaveMove)
      state = leaveMove.exitState ?? []
    }
  }

  return { moves: moves.slice(0, phraseCount), endState: state }
}
