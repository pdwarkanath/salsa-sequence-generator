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

  // Comb and Sombrero both exit a one-hand cross hold and restore the full
  // two-hand, straight, hands-down hold. Sombrero's choreography is not modelled.
  if (['comb', 'sombrero'].includes(move.baseMove.id) && isCrossHoldState(entryState)) {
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

function samePair(a: HandConnection, b: HandConnection): boolean {
  return a.leaderHand === b.leaderHand && a.followerHand === b.followerHand
}

function isStraightOpenConnection(connection: HandConnection): boolean {
  return (
    (connection.leaderHand === 'left' && connection.followerHand === 'right') ||
    (connection.leaderHand === 'right' && connection.followerHand === 'left')
  )
}

function isTwoHandStraight(state: HoldState): boolean {
  return state.length === 2 &&
    state.some((connection) => connection.leaderHand === 'left' && connection.followerHand === 'right') &&
    state.some((connection) => connection.leaderHand === 'right' && connection.followerHand === 'left')
}

function isTwoHandCross(state: HoldState): boolean {
  return state.length === 2 &&
    state.some((connection) => connection.leaderHand === 'left' && connection.followerHand === 'left') &&
    state.some((connection) => connection.leaderHand === 'right' && connection.followerHand === 'right')
}

function isSameCrossConnection(a: HoldState, b: HoldState): boolean {
  return isCrossHoldState(a) && isCrossHoldState(b) && samePair(a[0], b[0])
}

/**
 * Conservative MVP transition rules:
 * - From the starting two-hand straight hold, allow only straight two-hand
 *   states or either of the two open connections (LL-FR / LR-FL).
 * - A one-hand hold persists; its hand may move up/down.
 * - An open straight hold may switch between LL-FR and LR-FL.
 * - A cross hold is only entered by a hand-down variation of one of the four
 *   leader/follower straight turns.
 * - An existing cross hold can only be preserved with the exact same pairing;
 *   cross-to-cross swaps are deliberately not modelled.
 * - Comb and Sombrero restore both hands in the straight, hands-down position.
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

  // Present and Cumbia are deliberately simple: both use only the hand-down
  // LL-FR connection. Present may release the other hand from the initial
  // two-hand straight hold; Cumbia repeats that same one-hand connection.
  if (['present', 'cumbia'].includes(move.baseMove.id)) {
    const isLlFrDown = (state: HoldState) =>
      state.length === 1 &&
      state[0].leaderHand === 'left' &&
      state[0].followerHand === 'right' &&
      state[0].position === 'down'
    const startsWithLlFr = current.some((connection) =>
      connection.leaderHand === 'left' &&
      connection.followerHand === 'right' &&
      connection.position === 'down',
    )

    if (move.baseMove.id === 'present') {
      return startsWithLlFr && isLlFrDown(next)
    }
    return isLlFrDown(current) && isLlFrDown(next)
  }

  // Shine steps are only valid while disconnected.
  if (move.baseMove.category === 'shine') return current.length === 0 && next.length === 0

  // Two-hand crossed variations are valid outcomes of two-hand moves. They
  // must be followed by the move's configured turn/Flick exit.
  if (
    isTwoHandStraight(current) &&
    isTwoHandCross(next) &&
    move.moveVariation.handConnection === 'both_cross'
  ) {
    return true
  }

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

  // From one straight/open connection, the leader may release that hand
  // and connect with the other straight pairing. This is not a cross hold:
  // LL-FR <-> LR-FL is a valid open-hold change.
  if (
    current.length === 1 &&
    next.length === 1 &&
    isStraightOpenConnection(current[0]) &&
    isStraightOpenConnection(next[0])
  ) {
    return true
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

  // Only the four straight turns can create a cross hold, and only from
  // an existing one-hand straight/open connection. Walkthrough, Inside turn,
  // and Cross-body lead must preserve the current connection instead.
  const createsCrossHold = [
    'leader-left-turn',
    'leader-right-turn',
    'follower-left-turn',
    'follower-right-turn',
  ].includes(move.baseMove.id)
  const isCrossHold = isCrossHoldState(next)

  if (createsCrossHold && isCrossHold && next[0].position === 'down') {
    return current.length === 1 && isStraightOpenConnection(current[0])
  }

  // A move may continue an existing cross hold only by preserving the exact
  // same leader/follower hand pair. Cross-to-cross swaps are not modelled.
  if (isCrossHoldState(current) && isSameCrossConnection(current, next)) {
    return true
  }

  // Flick can resolve a two-hand crossed hold into a one-hand straight hold.
  if (
    move.baseMove.id === 'flick-exit' &&
    isTwoHandCross(current) &&
    next.length === 1 &&
    isStraightOpenConnection(next[0])
  ) {
    return true
  }

  // Comb and Sombrero exit a one-hand cross hold and restore both hands in
  // the straight, hands-down position.
  if (['comb', 'sombrero'].includes(move.baseMove.id) && isCrossHoldState(current)) {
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
