import { TUNINGS } from '../data/tunings.js'
import {
  CUSTOM_ID, MIN_MIDI, MAX_MIDI, MIN_STRINGS, MAX_STRINGS,
  midiToName, clampMidi, resizeTuning, groupByCategory,
} from '../utils/tuningUtils.js'
import styles from './TuningPicker.module.css'

const PRESET_GROUPS = Object.entries(groupByCategory(TUNINGS))
const COUNTS = Array.from({ length: MAX_STRINGS - MIN_STRINGS + 1 }, (_, i) => MIN_STRINGS + i)

/**
 * Tuning selector with a built-in editor for arbitrary string counts.
 * Controlled by useTuning() so the choice persists across pages.
 */
export default function TuningPicker({
  tuning, tuningId, setTuningId, customMidi, setCustomMidi, compact = false,
}) {
  const isCustom = tuningId === CUSTOM_ID

  function handleSelect(id) {
    // Seed the editor from whatever was showing, so "Custom" starts somewhere real.
    if (id === CUSTOM_ID && !isCustom) setCustomMidi([...tuning.midi])
    setTuningId(id)
  }

  const setString = (i, midi) =>
    setCustomMidi(customMidi.map((m, j) => (j === i ? clampMidi(midi) : m)))

  return (
    <div className={`${styles.wrap} ${compact ? styles.compact : ''}`}>
      <div className={styles.row}>
        <select
          className={styles.select}
          value={tuningId}
          onChange={e => handleSelect(e.target.value)}
          aria-label="Tuning"
        >
          {PRESET_GROUPS.map(([cat, list]) => (
            <optgroup key={cat} label={cat}>
              {list.map(t => (
                <option key={t.id} value={t.id}>
                  {t.name}{t.midi.length !== 6 ? ` · ${t.midi.length} str` : ''}
                </option>
              ))}
            </optgroup>
          ))}
          <optgroup label="Custom">
            <option value={CUSTOM_ID}>Custom tuning…</option>
          </optgroup>
        </select>

        {!isCustom && (
          <div className={styles.notes}>
            {tuning.strings.map((s, i) => (
              <span key={i} className={styles.note}>{s.replace(/-?\d+$/, '')}</span>
            ))}
            <button
              type="button"
              className={styles.editBtn}
              onClick={() => handleSelect(CUSTOM_ID)}
            >
              Edit…
            </button>
          </div>
        )}
      </div>

      {isCustom && (
        <div className={styles.editor}>
          <div className={styles.editorRow}>
            <span className={styles.editorLabel}>Strings</span>
            <div className={styles.counts}>
              {COUNTS.map(n => (
                <button
                  key={n}
                  type="button"
                  className={`${styles.countBtn} ${customMidi.length === n ? styles.countActive : ''}`}
                  onClick={() => setCustomMidi(resizeTuning(customMidi, n))}
                  aria-pressed={customMidi.length === n}
                >{n}</button>
              ))}
            </div>
            <button
              type="button"
              className={styles.resetBtn}
              onClick={() => setCustomMidi([40, 45, 50, 55, 59, 64])}
            >
              Reset to standard
            </button>
          </div>

          <div className={styles.strings}>
            {customMidi.map((midi, i) => {
              const num = customMidi.length - i   // string 1 is the highest
              return (
                <div key={i} className={styles.stringCard}>
                  <span className={styles.stringNum}>
                    {num}{i === 0 ? ' · low' : i === customMidi.length - 1 ? ' · high' : ''}
                  </span>
                  <span className={styles.stringNote}>{midiToName(midi)}</span>
                  <div className={styles.nudge}>
                    <button
                      type="button"
                      onClick={() => setString(i, midi + 1)}
                      disabled={midi >= MAX_MIDI}
                      aria-label={`Raise string ${num} a semitone`}
                    >▲</button>
                    <button
                      type="button"
                      onClick={() => setString(i, midi - 1)}
                      disabled={midi <= MIN_MIDI}
                      aria-label={`Lower string ${num} a semitone`}
                    >▼</button>
                  </div>
                </div>
              )
            })}
          </div>

          <p className={styles.hint}>
            Strings run low to high, left to right. Everything on this page —
            chord shapes, scale positions and playback — follows this tuning.
          </p>
        </div>
      )}
    </div>
  )
}
