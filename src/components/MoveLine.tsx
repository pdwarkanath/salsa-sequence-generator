import { useState } from 'react'
import type { Move } from '../types/dance'
import { describeState } from '../logic/holdState'

type Props = { move: Move; index: number }

export function MoveLine({ move, index }: Props) {
  const [expanded, setExpanded] = useState(false)
  const variation = move.moveVariation
  const connection = variation.handConnection === 'none'
    ? 'No hand connection'
    : variation.handConnection.replace('_', ' / ').toUpperCase()

  return (
    <li className="move-line">
      <span className="move-number">{index + 1}</span>
      <div className="move-content">
        <div className="move-main-row">
          <span className="move-copy">
            <strong>{move.baseMove.name}</strong>
            {variation.handPosition !== 'none' && <small>Hand {variation.handPosition}</small>}
          </span>
          <button className="expand-button" type="button" aria-expanded={expanded}
            onClick={() => setExpanded(value => !value)}>
            {expanded ? 'Hide details −' : 'Details +'}
          </button>
        </div>
        {expanded && (
          <div className="move-details">
            <span>{connection}</span>
            {move.entryState && <span>Starting hold: {describeState(move.entryState)}</span>}
            {move.exitState && <span>Ending hold: {describeState(move.exitState)}</span>}
            {move.exitOptions?.length ? <span>Known follow-up: {move.exitOptions.map(option => option.baseMove.name).join(' or ')}</span> : null}
          </div>
        )}
      </div>
    </li>
  )
}
