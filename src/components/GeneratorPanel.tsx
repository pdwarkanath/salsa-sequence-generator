type Props = {
  duration: number
  bpm: number
  error: string
  onDurationChange: (value: number) => void
  onBpmChange: (value: number) => void
  onGenerate: () => void
}

export function GeneratorPanel({ duration, bpm, error, onDurationChange, onBpmChange, onGenerate }: Props) {
  return (
    <section className="generator-panel">
      <div className="panel-heading">
        <div><p className="eyebrow">YOUR SONG</p><h2>Set the tempo</h2></div>
        <span className="panel-note">One move = one 8-beat phrase</span>
      </div>
      <div className="control-grid">
        <label className="range-control">
          <span className="range-label"><span>Song length</span><strong>{duration < 1 ? `${Math.round(duration * 60)} sec` : `${duration.toFixed(1)} min`}</strong></span>
          <input type="range" min="0.5" max="6" step="0.5" value={duration} onChange={event => onDurationChange(Number(event.target.value))} />
          <span className="range-ends"><span>30 sec</span><span>6 min</span></span>
        </label>
        <label className="range-control">
          <span className="range-label"><span>Tempo</span><strong>{bpm} BPM</strong></span>
          <input type="range" min="100" max="240" step="5" value={bpm} onChange={event => onBpmChange(Number(event.target.value))} />
          <span className="range-ends"><span>100 BPM</span><span>240 BPM</span></span>
        </label>
      </div>
      <button className="generate-button" onClick={onGenerate}><span>Generate dance</span><span aria-hidden="true">↗</span></button>
      <p className="generator-footnote">The arrangement alternates partner work and shines as the song progresses.</p>
      {error && <p className="error-message">{error}</p>}
    </section>
  )
}
