import type { GeneratedSection } from '../types/dance'
import { SectionCard } from './SectionCard'

type Props = { sections: GeneratedSection[]; duration: number; bpm: number }

export function Results({ sections, duration, bpm }: Props) {
  const totalMoves = sections.reduce((total, section) => total + section.moves.length, 0)
  return (
    <section className="results">
      <div className="results-heading">
        <div>
          <p className="eyebrow">YOUR ARRANGEMENT</p>
          <h2>{duration < 1 ? `${Math.round(duration * 60)} seconds` : `${duration.toFixed(1)} minutes`} at {bpm} BPM</h2>
        </div>
        <div className="result-count"><strong>{totalMoves}</strong><span>phrases</span></div>
      </div>
      <div className="timeline">
        {sections.map((section, index) => <SectionCard key={`${section.startBeat}-${section.kind}`} section={section} index={index} bpm={bpm} />)}
      </div>
    </section>
  )
}
