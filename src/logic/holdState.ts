import type { HandConnection, HoldState, Move } from '../types/dance'

export const START_HOLD: HoldState = [
  { leaderHand: 'left', followerHand: 'right', position: 'down' },
  { leaderHand: 'right', followerHand: 'left', position: 'down' },
]

function connectionKey(connection: HandConnection): string {
  return `${connection.leaderHand}_${connection.followerHand}_${connection.position}`
}

export function normalizeState(state: HoldState): string {
  return state.map(connectionKey).sort().join('|')
}

export function statesEqual(a: HoldState, b: HoldState): boolean {
  return normalizeState(a) === normalizeState(b)
}

export function stateFromVariation(move: Move, entryState: HoldState = []): HoldState {
  // Forward basic is the opening/reconnection move: it establishes the
  // simple two-hand, straight, hands-down hold.
  if (move.baseMove.id === 'forward-basic') return START_HOLD

  // Leave releases the partner connection before the shine section.
  if (move.baseMove.id === 'leave') return []

  // Comb exits a one-hand cross hold and restores the full two-hand,
  // straight, hands-down hold.
  if (move.baseMove.id === 'comb' && isCrossHoldState(entryState)) {
    return START_HOLD
  }

  const { handConnection, handPosition } = move.moveVariation
  if (handConnection === 'none' || handPosition === 'none') return []

  const pairs: Record<string, Array<[HandConnection['leaderHand'], HandConnection['followerHand']]>> = {
    ll_fr: [['left', 'right']],
    ll_fl: [['left', 'left']],
    lr_fr: [['right', 'right']],
    lr_fl: [['right', 'left']],
    both_straight: [['left', 'right'], ['right', 'left']],
    both_cross: [['left', 'left'], ['right', 'right']],
  }

  return (pairs[handConnection] ?? []).map(([leaderHand, followerHand]) => ({
    leaderHand,
    followerHand,
    position: handPosition,
  }))
}

function isSingleConnection(state: HoldState): boolean {
  return state.length === 1
}

function samePair(a: HandConnection, b: HandConnection): boolean {
  return a.leaderHand === b.leaderHand && a.followerHand === b.followerHand
}

/**
 * Conservative MVP transition rules:
 * - From the starting two-hand straight hold, allow only straight two-hand
 *   states or either of the two open connections (LL-FR / LR-FL).
 * - A one-hand hold persists; its hand may move up/down.
 * - A cross hold is only entered by moves explicitly known to create it.
 * - From a two-hand straight hold, dropping one hand is allowed, but changing
 *   the remaining hand's pairing is not.
 * - A move's hand-down cross variation is treated as a cross-hold result only
 *   for the known cross-hold-producing moves.
 *
 * This is deliberately conservative. Add explicit move transition rules as
 * more choreography mechanics are confirmed.
 */
export function canMoveToState(
  current: HoldState,
  next: HoldState,
  move: Move,
): boolean {
  // Forward basic establishes the initial two-hand straight-down hold.
  if (move.baseMove.id === 'forward-basic') {
    return (current.length === 0 || statesEqual(current, START_HOLD)) && statesEqual(next, START_HOLD)
  }

  // Leave releases the partner connection for shines.
  if (move.baseMove.id === 'leave') return current.length > 0 && next.length === 0

  // Shine steps are only valid while disconnected.
  if (move.baseMove.category === 'shine') return current.length === 0 && next.length === 0

  // Initial position: two hands, straight, down. Allow the confirmed two-hand
  // up turn variations as well as open one-hand holds.
  if (statesEqual(current, START_HOLD)) {
    const allowed = [
      // Both hands straight, either down or up (two-hand turns).
      [
        { leaderHand: 'left', followerHand: 'right', position: 'down' },
        { leaderHand: 'right', followerHand: 'left', position: 'down' },
      ],
      [
        { leaderHand: 'left', followerHand: 'right', position: 'up' },
        { leaderHand: 'right', followerHand: 'left', position: 'up' },
      ],
      // Open hold LL-FR, either hand position.
      [{ leaderHand: 'left', followerHand: 'right', position: 'down' }],
      [{ leaderHand: 'left', followerHand: 'right', position: 'up' }],
      // Open hold LR-FL, either hand position.
      [{ leaderHand: 'right', followerHand: 'left', position: 'down' }],
      [{ leaderHand: 'right', followerHand: 'left', position: 'up' }],
    ] as HoldState[]
    return allowed.some((state) => statesEqual(state, next))
  }

  // Same hold can persist; only the position may change.
  if (current.length === next.length && current.length > 0) {
    const sameConnections = current.every((connection) =>
      next.some((candidate) => samePair(connection, candidate)),
    )
    if (sameConnections) return true
  }

  // From a two-hand straight hold, one hand may be released while the other
  // remains connected. Do not permit a pairing swap.
  if (current.length === 2 && next.length === 1) {
    const retained = next[0]
    const wasConnected = current.some((connection) => samePair(connection, retained))
    const isStraightPair =
      (retained.leaderHand === 'left' && retained.followerHand === 'right') ||
      (retained.leaderHand === 'right' && retained.followerHand === 'left')
    if (wasConnected && isStraightPair) return true
  }

  // Straight one-hand variations of Walkthrough, Cross-body lead, and Inside
  // turn simply retain their straight hold. Their crossed one-hand variations
  // create a cross hold and therefore carry a Comb exit in the move catalogue.
  const createsCrossHold = [
    'walkthrough',
    'leader-right-turn',
    'cross-body-lead',
    'inside-turn',
  ].includes(move.baseMove.id)
  const isCrossHold = next.length === 1 &&
    ((next[0].leaderHand === 'left' && next[0].followerHand === 'left') ||
     (next[0].leaderHand === 'right' && next[0].followerHand === 'right'))

  if (createsCrossHold && isCrossHold && next[0].position === 'down') {
    return current.length > 0
  }

  // Comb exits a one-hand cross hold and restores both hands in the
  // straight, hands-down position.
  if (move.baseMove.id === 'comb' && isCrossHoldState(current)) {
    return statesEqual(next, START_HOLD)
  }

  return false
}

export function isCrossHoldState(state: HoldState): boolean {
  return state.length === 1 &&
    ((state[0].leaderHand === 'left' && state[0].followerHand === 'left') ||
     (state[0].leaderHand === 'right' && state[0].followerHand === 'right'))
}

export function describeState(state: HoldState): string {
  if (state.length === 0) return 'No hand connection'
  return state.map(({ leaderHand, followerHand, position }) =>
    `${position} · L${leaderHand[0].toUpperCase()}–F${followerHand[0].toUpperCase()}`,
  ).join(' + ')
}
