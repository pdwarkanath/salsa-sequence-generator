import type { Move } from '../types/dance'

// Turns are useful, but too many in a row make a social-dance sequence tiring.
// Forward basic gets a modest preference whenever the current hold allows it.
const TURN_WEIGHT = 0.35
const TWO_HAND_FOLLOWER_TURN_WEIGHT = 3.5
const FORWARD_BASIC_WEIGHT = 2.5

export function isTurnMove(move: Move): boolean {
  return move.baseMove.id.includes('turn')
}

function isTwoHandFollowerTurn(move: Move): boolean {
  const isFollowerTurn =
    move.baseMove.id === 'follower-left-turn' ||
    move.baseMove.id === 'follower-right-turn'
  return isFollowerTurn && move.moveVariation.handConnection === 'both_straight' &&
    move.moveVariation.handPosition === 'up'
}

export function pickMove(candidates: Move[], previous?: Move): Move {
  if (!candidates.length) throw new Error('Cannot select from an empty move list.')

  // Never generate consecutive turn moves when another compatible option exists.
  let pool = candidates
  if (previous && isTurnMove(previous)) {
    const withoutTurn = candidates.filter((move) => !isTurnMove(move))
    if (withoutTurn.length) pool = withoutTurn
  }

  const weighted = pool.map((move) => ({
    move,
    weight: move.baseMove.id === 'forward-basic'
      ? FORWARD_BASIC_WEIGHT
      : isTwoHandFollowerTurn(move) ? TWO_HAND_FOLLOWER_TURN_WEIGHT
      : isTurnMove(move) ? TURN_WEIGHT : 1,
  }))
  const totalWeight = weighted.reduce((sum, item) => sum + item.weight, 0)
  let cursor = Math.random() * totalWeight

  for (const item of weighted) {
    cursor -= item.weight
    if (cursor < 0) return item.move
  }
  return weighted[weighted.length - 1].move
}

export function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)]
}
