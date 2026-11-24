export type Hand = 'left' | 'right'
export type HandPosition = 'up' | 'down'

export type HandConnection = {
  leaderHand: Hand
  followerHand: Hand
  position: HandPosition
}

export type HoldState = HandConnection[]

export type MoveVariation = {
  id: string
  name: string
  handPosition: HandPosition | 'none'
  handConnection:
    | 'll_fr'
    | 'll_fl'
    | 'lr_fr'
    | 'lr_fl'
    | 'both_straight'
    | 'both_cross'
    | 'none'
  notes?: string
}

export type BaseMove = {
  id: string
  name: string
  category: 'partner' | 'shine'
  variations: MoveVariation[]
}

/**
 * A concrete use of a base move + variation in a sequence.
 * entryState is the hold before the move; exitState is the hold after it.
 */
export type Move = {
  baseMove: BaseMove
  moveVariation: MoveVariation
  entryState?: HoldState
  exitState?: HoldState
  exitOptions?: Move[]
}

export type GeneratedSection = {
  kind: 'partner' | 'shine'
  startBeat: number
  beats: number
  moves: Move[]
  startState?: HoldState
  endState?: HoldState
}
