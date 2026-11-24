import { useState } from 'react'
import { generateSong } from './logic/generator'
import type { GeneratedSection } from './types/dance'
import { Hero } from './components/Hero'
import { GeneratorPanel } from './components/GeneratorPanel'
import { Results } from './components/Results'
import { Footer } from './components/Footer'
import './App.css'

export default function App() {
  const [duration, setDuration] = useState(0.5)
  const [bpm, setBpm] = useState(180)
  const [sections, setSections] = useState<GeneratedSection[] | null>(null)
  const [error, setError] = useState('')

  function handleGenerate() {
    try {
      setError('')
      setSections(generateSong(duration, bpm))
    } catch (err) {
      setSections(null)
      setError(err instanceof Error ? err.message : 'Could not generate a song.')
    }
  }

  return (
    <main className="app-shell">
      <Hero />
      <GeneratorPanel duration={duration} bpm={bpm} error={error}
        onDurationChange={setDuration} onBpmChange={setBpm} onGenerate={handleGenerate} />
      {sections && <Results sections={sections} duration={duration} bpm={bpm} />}
      <Footer />
    </main>
  )
}
