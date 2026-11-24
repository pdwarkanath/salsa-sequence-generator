import type { GeneratedSection, Move } from '../types/dance'
import { getMoves } from '../data/moves'
import { START_HOLD } from './holdState'
import { roundToPhrase } from './phrases'
import { buildPartnerSequence } from './partnerSequence'
import { buildShines } from './shineSequence'

/** Compose partner-work and shine blocks into a rough song arrangement. */
export function generateSong(durationMinutes: number, bpm: number): GeneratedSection[] {
  const allMoves = getMoves()
  const partnerPool = allMoves.filter((move) => move.baseMove.category === 'partner')
  const shinePool = allMoves.filter((move) => move.baseMove.category === 'shine')

  if (!partnerPool.length || !shinePool.length) {
    throw new Error('The move library needs both partner moves and shines.')
  }

  const totalBeats = roundToPhrase(durationMinutes * bpm)
  const partnerCycleBeats = roundToPhrase(bpm) // approximately 60 seconds
  const shineCycleBeats = roundToPhrase((bpm * 20) / 60) // approximately 20 seconds
  const sections: GeneratedSection[] = []
  let beatCursor = 0
  let nextKind: 'partner' | 'shine' = 'partner'

  while (beatCursor < totalBeats) {
    const remaining = totalBeats - beatCursor
    const target = nextKind === 'partner' ? partnerCycleBeats : shineCycleBeats
    const sectionBeats = Math.max(8, Math.ceil(Math.min(target, remaining) / 8) * 8)

    if (nextKind === 'partner') {
      const generated = buildPartnerSequence(sectionBeats, partnerPool)
      sections.push({
        kind: 'partner', startBeat: beatCursor, beats: sectionBeats,
        moves: generated.moves, startState: START_HOLD, endState: generated.endState,
      })
    } else {
      sections.push({
        kind: 'shine', startBeat: beatCursor, beats: sectionBeats,
        moves: buildShines(sectionBeats, shinePool), startState: [], endState: [],
      })
    }

    beatCursor += sectionBeats
    nextKind = nextKind === 'partner' ? 'shine' : 'partner'
  }

  return sections
}
