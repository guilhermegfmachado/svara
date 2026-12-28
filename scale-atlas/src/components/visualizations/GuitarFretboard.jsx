import { intervalsToSemitones } from '../../utils/scaleUtils.js'
import { CHROMATIC, midiToName } from '../../utils/tuningUtils.js'
import styles from './GuitarFretboard.module.css'

const FRET_COUNT = 13
const INLAYS = new Set([3, 5, 7, 9])   // single dots
const DOUBLE_INLAY = 12                // double dot at the octave
const STANDARD = [40, 45, 50, 55, 59, 64]

/**
 * Scale positions on a fretboard of any tuning and string count.
 * `tuningMidi` runs low -> high; strings render high on top, as a player sees them.
 */
export default function GuitarFretboard({ scale, rootNote = 'C', tuningMidi = STANDARD }) {
  const rootIdx = CHROMATIC.indexOf(rootNote)
  const semitones = new Set(intervalsToSemitones(scale.intervalFormula))

  const isInScale = midi => semitones.has((midi - rootIdx + 120) % 12)
  const isRoot = midi => midi % 12 === ((rootIdx % 12) + 12) % 12

  const highToLow = [...tuningMidi].reverse()

  return (
    <div className={styles.wrapper}>
      <div className={styles.fretboard}>
        {highToLow.map((open, i) => (
          <div key={i} className={styles.stringRow}>
            <div className={styles.stringLabel}>{midiToName(open)}</div>
            <div className={styles.frets}>
              <div
                className={styles.stringLine}
                style={{ height: `${1 + (i / Math.max(1, highToLow.length - 1)) * 2.2}px` }}
              />
              {Array.from({ length: FRET_COUNT }, (_, fret) => {
                const midi = open + fret
                const inScale = isInScale(midi)
                return (
                  <div key={fret} className={`${styles.fretCell} ${fret === 0 ? styles.nutCell : ''}`}>
                    {inScale && (
                      <div className={`${styles.dot} ${isRoot(midi) ? styles.rootDot : ''}`}>
                        {CHROMATIC[midi % 12]}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        ))}

        <div className={styles.stringRow}>
          <div className={styles.stringLabel} />
          <div className={styles.fretNumbers}>
            {Array.from({ length: FRET_COUNT }, (_, fret) => (
              <div key={fret} className={styles.fretNumCell}>
                <span className={INLAYS.has(fret) || fret === DOUBLE_INLAY ? styles.marked : ''}>
                  {fret}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <p className={styles.note}>
        Root <strong>{rootNote}</strong> in orange · scale tones in grey ·
        {' '}{tuningMidi.length} strings, {tuningMidi.map(midiToName).join(' ')}
      </p>
    </div>
  )
}
