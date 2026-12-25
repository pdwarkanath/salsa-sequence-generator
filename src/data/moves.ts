// Salsa Blocks move catalogue
// Reusable hand-connection variations, permitted variations per base move,
// and concrete Move records with known exit options.

import type { BaseMove, Move, MoveVariation } from "../types/dance"

const connectionDefinitions = [
  { id: 'll_fr', label: 'Leader left – Follower right' },
  { id: 'll_fl', label: 'Leader left – Follower left' },
  { id: 'lr_fr', label: 'Leader right – Follower right' },
  { id: 'lr_fl', label: 'Leader right – Follower left' },
  { id: 'both_straight', label: 'Both hands – straight' },
  { id: 'both_cross', label: 'Both hands – crossed' },
] as const

const oneHandConnections = connectionDefinitions.filter(
  ({ id }) => id !== 'both_straight' && id !== 'both_cross',
)
const twoHandConnections = connectionDefinitions.filter(
  ({ id }) => id === 'both_straight' || id === 'both_cross',
)

const partnerVariations: MoveVariation[] = [
  ...oneHandConnections.flatMap(({ id, label }) =>
    (['up', 'down'] as const).map((handPosition) => ({
      id: `${handPosition}_${id}`,
      name: `${handPosition === 'up' ? 'Hand up' : 'Hand down'} · ${label}`,
      handPosition,
      handConnection: id,
    })),
  ),
  ...twoHandConnections.map(({ id, label }) => ({
    id: `up_${id}`,
    name: `Hand up · ${label}`,
    handPosition: 'up' as const,
    handConnection: id,
  })),
]

const soloVariation: MoveVariation = {
  id: 'solo',
  name: 'Solo / no hand connection',
  handPosition: 'none',
  handConnection: 'none',
}

const forwardBasicVariation: MoveVariation = {
  id: 'down_both_straight',
  name: 'Hand down · Both hands – straight',
  handPosition: 'down',
  handConnection: 'both_straight',
}

export const moveVariations: MoveVariation[] = [
  ...partnerVariations,
  forwardBasicVariation,
  soloVariation,
]

const variation = (id: string): MoveVariation => {
  const found = moveVariations.find((item) => item.id === id)
  if (!found) throw new Error(`Unknown variation: ${id}`)
  return found
}

const variations = (...ids: string[]) => ids.map(variation)
const allPartnerVariationIds = partnerVariations.map(({ id }) => id)
const oneHandDownVariationIds = [
  'down_ll_fr',
  'down_lr_fl',
  'down_ll_fl',
  'down_lr_fr',
]

const shineVariation = (id: string, name: string): MoveVariation => ({
  id,
  name,
  handPosition: 'none',
  handConnection: 'none',
})

const shineNames = [
  'In-place basic',
  'Side basic',
  'Half & Half',
  'Suzy Q',
  'Tres tres',
  'Rock step',
  'Boogaloo',
  'Toe heel',
]

export const baseMoves: BaseMove[] = [
  {
    id: 'forward-basic',
    name: 'Forward basic',
    category: 'partner',
    variations: variations('down_both_straight'),
  },
  {
    id: 'follower-right-turn',
    name: 'Follower right turn',
    category: 'partner',
    variations: variations(...allPartnerVariationIds),
  },
  {
    id: 'follower-left-turn',
    name: 'Follower left turn',
    category: 'partner',
    variations: variations(...allPartnerVariationIds),
  },
  {
    id: 'leader-right-turn',
    name: 'Leader right turn',
    category: 'partner',
    variations: variations(
      ...partnerVariations
        .filter(({ handConnection }) => !handConnection.startsWith('both_'))
        .map(({ id }) => id),
    ),
  },
  {
    id: 'leader-left-turn',
    name: 'Leader left turn',
    category: 'partner',
    variations: variations(
      ...partnerVariations
        .filter(({ handConnection }) => !handConnection.startsWith('both_'))
        .map(({ id }) => id),
    ),
  },
  {
    id: 'cross-body-lead',
    name: 'Cross-body lead',
    category: 'partner',
    variations: variations(...oneHandDownVariationIds),
  },
  {
    id: 'walkthrough',
    name: 'Walkthrough',
    category: 'partner',
    variations: variations(...allPartnerVariationIds),
  },
  {
    id: 'inside-turn',
    name: 'Inside turn',
    category: 'partner',
    variations: variations(...allPartnerVariationIds),
  },
  {
    id: 'outside-turn',
    name: 'Outside turn',
    category: 'partner',
    variations: variations(...allPartnerVariationIds),
  },
  {
    id: 'comb',
    name: 'Comb',
    category: 'partner',
    variations: variations('down_ll_fl', 'down_lr_fr'),
  },
  {
    id: 'sombrero',
    name: 'Sombrero',
    category: 'partner',
    variations: variations('down_ll_fl', 'down_lr_fr'),
  },
  {
    id: 'present',
    name: 'Present',
    category: 'partner',
    variations: variations('down_ll_fr'),
  },
  {
    id: 'cumbia',
    name: 'Cumbia',
    category: 'partner',
    variations: variations('down_ll_fr'),
  },
  {
    id: 'leave',
    name: 'Leave (to shines)',
    category: 'partner',
    variations: variations('down_ll_fr', 'down_lr_fl'),
  },
  {
    id: 'flick-exit',
    name: 'Flick (two-hand turn exit)',
    category: 'partner',
    variations: variations('down_ll_fr', 'down_lr_fl'),
  },
  ...shineNames.map((name) => ({
    id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    name,
    category: 'shine' as const,
    variations: [soloVariation],
  })),
  {
    id: 'cross-over',
    name: 'Cross over',
    category: 'shine',
    variations: [
      shineVariation('cross-over-forward', 'Forward'),
      shineVariation('cross-over-back', 'Back'),
      shineVariation('cross-over-half-and-half', 'Half & Half'),
    ],
  },
]

const moveByKey = new Map<string, Move>()

for (const baseMove of baseMoves) {
  for (const moveVariation of baseMove.variations) {
    moveByKey.set(`${baseMove.id}:${moveVariation.id}`, {
      baseMove,
      moveVariation,
    })
  }
}

const getMove = (baseMoveId: string, variationId: string): Move => {
  const move = moveByKey.get(`${baseMoveId}:${variationId}`)
  if (!move) throw new Error(`Move not found: ${baseMoveId} / ${variationId}`)
  return move
}

const twoHandVariations = ['up_both_straight', 'up_both_cross']

for (const variationId of twoHandVariations) {
  getMove('follower-right-turn', variationId).exitOptions = [
    getMove('follower-left-turn', variationId),
    ...(variationId === 'up_both_straight'
      ? [getMove('flick-exit', 'down_lr_fl')]
      : []),
  ]
  getMove('follower-left-turn', variationId).exitOptions = [
    getMove('follower-right-turn', variationId),
    ...(variationId === 'up_both_straight'
      ? [getMove('flick-exit', 'down_ll_fr')]
      : []),
  ]
}

for (const variationId of twoHandVariations) {
  getMove('inside-turn', variationId).exitOptions = [
    getMove('follower-right-turn', variationId),
    getMove('flick-exit', 'down_lr_fl'),
  ]
  getMove('walkthrough', variationId).exitOptions = [
    getMove('follower-left-turn', variationId),
    getMove('flick-exit', 'down_ll_fr'),
  ]
}

for (const baseMove of baseMoves) {
  if (baseMove.category !== 'partner' || ['comb', 'sombrero'].includes(baseMove.id)) continue

  for (const moveVariation of baseMove.variations) {
    const isCrossConnection =
      moveVariation.handConnection === 'll_fl' ||
      moveVariation.handConnection === 'lr_fr'

    if (moveVariation.handPosition === 'down' && isCrossConnection) {
      const comb = moveByKey.get(`comb:${moveVariation.id}`)
      const sombrero = moveByKey.get(`sombrero:${moveVariation.id}`)
      if (comb || sombrero) {
        getMove(baseMove.id, moveVariation.id).exitOptions = [
          ...(comb ? [comb] : []),
          ...(sombrero ? [sombrero] : []),
        ]
      }
    }
  }
}

export const getMoves = (): Move[] => [...moveByKey.values()]

export const getBaseMove = (id: string): BaseMove | undefined =>
  baseMoves.find((move) => move.id === id)

export const getMovesForBaseMove = (baseMoveId: string): Move[] =>
  baseMoves
    .filter((baseMove) => baseMove.id === baseMoveId)
    .flatMap((baseMove) =>
      baseMove.variations.map((moveVariation) => ({
        baseMove,
        moveVariation,
        exitOptions: moveByKey.get(`${baseMove.id}:${moveVariation.id}`)?.exitOptions,
      })),
    )

export const getMoveByIds = (
  baseMoveId: string,
  variationId: string,
): Move | undefined => moveByKey.get(`${baseMoveId}:${variationId}`)
