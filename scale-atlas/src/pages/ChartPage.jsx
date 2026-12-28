import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { buildKeyChords } from '../utils/chartUtils.js'
import { findVoicings, voicingToMidi, NOTE_NAMES } from '../utils/chordUtils.js'
import { strumMidiNotes } from '../utils/audioUtils.js'
import { useTuning } from '../hooks/useTuning.js'
import TuningPicker from '../components/TuningPicker.jsx'
import ChordDiagram from '../components/visualizations/ChordDiagram.jsx'
import GuitarFretboard from '../components/visualizations/GuitarFretboard.jsx'
import styles from './ChartPage.module.css'

// The scales people actually use as keys, surfaced above the full list.
const COMMON = [
  'major-scale', 'natural-minor-scale', 'harmonic-minor-scale', 'melodic-minor-scale',
  'dorian-mode', 'mixolydian-mode', 'phrygian-mode', 'lydian-mode',
  'blues-scale', 'pentatonic-major', 'pentatonic-minor',
]

export default function ChartPage({ scales = [] }) {
  const { tuning, tuningId, setTuningId, customMidi, setCustomMidi } = useTuning()
  const [rootPc, setRootPc] = useState(0)
  const [scaleId, setScaleId] = useState('major-scale')
  const [sevenths, setSevenths] = useState(false)
  const [playing, setPlaying] = useState(null)

  const common = COMMON.map(id => scales.find(s => s.id === id)).filter(Boolean)
  const rest = scales.filter(s => !COMMON.includes(s.id))
    .slice().sort((a, b) => a.name.localeCompare(b.name))
  const scale = scales.find(s => s.id === scaleId) || common[0] || scales[0]

  const chords = useMemo(
    () => (scale ? buildKeyChords(scale.intervalFormula, rootPc, { sevenths }) : []),
    [scale, rootPc, sevenths]
  )

  // Every chord in the key, voiced for the current tuning, in one pass.
  const voiced = useMemo(() => chords.map(c => ({
    ...c,
    voicing: findVoicings(tuning.midi, c.rootPc, c.intervals, 1)[0] || null,
  })), [chords, tuning])

  async function play(c) {
    if (!c.voicing) return
    setPlaying(c.degree)
    await strumMidiNotes(voicingToMidi(c.voicing, tuning.midi))
    setTimeout(() => setPlaying(null), 1400)
  }

  const keyName = `${NOTE_NAMES[rootPc]} ${scale ? scale.name.replace(/ Scale$/, '') : ''}`

  return (
    <div className={styles.page}>
      {/* ── Controls ── */}
      <div className={styles.controls}>
        <div className={styles.group}>
          <label className={styles.label}>Key</label>
          <div className={styles.roots}>
            {NOTE_NAMES.map((n, i) => (
              <button
                key={n}
                className={`${styles.rootBtn} ${i === rootPc ? styles.rootActive : ''}`}
                onClick={() => setRootPc(i)}
              >{n}</button>
            ))}
          </div>
        </div>

        <div className={styles.group}>
          <label className={styles.label} htmlFor="chart-scale">Scale</label>
          <div className={styles.scaleRow}>
            <select
              id="chart-scale"
              className={styles.select}
              value={scaleId}
              onChange={e => setScaleId(e.target.value)}
            >
              <optgroup label="Common keys">
                {common.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </optgroup>
              <optgroup label={`All scales (${rest.length})`}>
                {rest.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </optgroup>
            </select>
            <div className={styles.toggle} role="group" aria-label="Chord size">
              <button
                className={`${styles.toggleBtn} ${!sevenths ? styles.toggleActive : ''}`}
                onClick={() => setSevenths(false)}
                aria-pressed={!sevenths}
              >Triads</button>
              <button
                className={`${styles.toggleBtn} ${sevenths ? styles.toggleActive : ''}`}
                onClick={() => setSevenths(true)}
                aria-pressed={sevenths}
              >7ths</button>
            </div>
          </div>
        </div>

        <div className={styles.group}>
          <label className={styles.label}>Tuning</label>
          <TuningPicker
            tuning={tuning} tuningId={tuningId} setTuningId={setTuningId}
            customMidi={customMidi} setCustomMidi={setCustomMidi}
          />
        </div>
      </div>

      {/* ── The scale, alongside the chords built from it ── */}
      {scale && (
        <section className={styles.scaleSection}>
          <div className={styles.sectionHead}>
            <h2 className={styles.sectionTitle}>{keyName}</h2>
            <Link to={`/scale/${scale.id}`} className={styles.moreLink}>Scale details →</Link>
          </div>
          <GuitarFretboard
            scale={scale}
            rootNote={NOTE_NAMES[rootPc]}
            tuningMidi={tuning.midi}
          />
        </section>
      )}

      <section>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>
            Chords in this key
            <span className={styles.count}>{voiced.length}</span>
          </h2>
          <span className={styles.hint}>Click any chord to hear it</span>
        </div>

        {voiced.length === 0 ? (
          <p className={styles.empty}>
            {scale ? `${scale.name} has too few notes to stack chords from.` : 'Pick a scale.'}
          </p>
        ) : (
          <div className={styles.grid}>
            {voiced.map(c => (
              <button
                key={c.degree}
                className={`${styles.card} ${playing === c.degree ? styles.cardPlaying : ''}`}
                onClick={() => play(c)}
                disabled={!c.voicing}
                title={c.voicing ? `Play ${c.name}` : 'No playable voicing in this tuning'}
              >
                <div className={styles.cardHead}>
                  <span className={styles.numeral}>{c.label}</span>
                  <span className={`${styles.chordName} ${c.substituted ? styles.fitted : ''}`}>
                    {c.name}
                  </span>
                </div>
                {c.voicing ? (
                  <ChordDiagram
                    voicing={c.voicing}
                    tuningMidi={tuning.midi}
                    rootSemitone={c.rootPc}
                  />
                ) : (
                  <span className={styles.noShape}>no shape<br />in this tuning</span>
                )}
                {c.named && <span className={styles.cardNotes}>{c.notes.join(' · ')}</span>}
              </button>
            ))}
          </div>
        )}

        {voiced.some(c => c.substituted) && (
          <p className={styles.footnote}>
            This scale isn’t built in thirds, so stacking its steps gives no standard
            chords. The underlined names are instead the best-known chords whose notes
            all fall inside the scale.
          </p>
        )}
      </section>
    </div>
  )
}
