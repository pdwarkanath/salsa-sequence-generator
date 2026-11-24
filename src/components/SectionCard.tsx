import type { GeneratedSection } from '../types/dance'
import { MoveLine } from './MoveLine'

function formatTime(beat: number, bpm: number): string {
  const seconds = (beat / bpm) * 60
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = Math.floor(seconds % 60)
  return `${minutes}:${String(remainingSeconds).padStart(2, '0')}`
}

type Props = { section: GeneratedSection; index: number; bpm: number }

export function SectionCard({ section, index, bpm }: Props) {
  const duration = (section.beats / bpm) * 60
  return (
    <section className={`section-card ${section.kind}`}>
      <div className="section-heading">
        <div>
          <span className="eyebrow">SECTION {index + 1}</span>
          <h2>{section.kind === 'partner' ? 'Partner work' : 'Shines'}</h2>
        </div>
        <div className="section-meta">
          <strong>{formatTime(section.startBeat, bpm)}</strong>
          <span>{Math.round(duration)} sec · {section.beats} beats</span>
        </div>
      </div>
      <ol className="move-list">
        {section.moves.map((move, moveIndex) => (
          <MoveLine key={`${section.startBeat}-${move.baseMove.id}-${move.moveVariation.id}-${moveIndex}`} move={move} index={moveIndex} />
        ))}
      </ol>
    </section>
  )
}
