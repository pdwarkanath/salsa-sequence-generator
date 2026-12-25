import type { Move } from '../types/dance'

type Props = { move: Move; index: number }

function getEntryNotation(move: Move): string | null {
  const { handPosition, handConnection } = move.moveVariation

  if (move.baseMove.category === 'shine') {
    return move.moveVariation.id === 'solo' ? null : move.moveVariation.name
  }
  if (handConnection === 'none' || handPosition === 'none') return null

  const position = handPosition === 'up' ? '↑' : '↓'

  if (handConnection === 'both_straight' || handConnection === 'both_cross') {
    // These two-hand turn finishes have crossed physical hands even when the
    // connection pairing is labelled both_straight in the state model.
    const crossedTurnMoves = [
      'follower-right-turn',
      'follower-left-turn',
      'walkthrough',
      'inside-turn',
    ]
    const crossed = handConnection === 'both_cross' ||
      (handPosition === 'up' && crossedTurnMoves.includes(move.baseMove.id))
    return `2H ${position} ${crossed ? 'XX' : 'S'}`
  }

  const leaderHand = handConnection.startsWith('ll_') ? 'L' : 'R'
  const hold = ['ll_fl', 'lr_fr'].includes(handConnection) ? 'X' : 'S'
  return `${leaderHand} ${position} ${hold}`
}

export function MoveLine({ move, index }: Props) {
  const notation = getEntryNotation(move)

  return (
    <li className="move-line">
      <span className="move-number">{index + 1}</span>
      <div className="move-content">
        <div className="move-main-row">
          <strong className="move-name">{move.baseMove.name}</strong>
          {notation && <span className="move-notation">{notation}</span>}
        </div>
      </div>
    </li>
  )
}
