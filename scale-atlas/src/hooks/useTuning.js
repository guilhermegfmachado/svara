import { useLocalStorage } from './useLocalStorage.js'
import { TUNINGS } from '../data/tunings.js'
import {
  CUSTOM_ID, DEFAULT_CUSTOM_MIDI, tuningFromMidi, clampMidi,
} from '../utils/tuningUtils.js'

const STANDARD = TUNINGS.find(t => t.id === 'standard') || TUNINGS[0]

/**
 * The instrument the whole site is currently describing. Persisted, so a
 * tuning chosen on the Guitar page still applies when a scale is opened.
 */
export function useTuning() {
  const [tuningId, setTuningId] = useLocalStorage('sa-tuning-id', 'standard')
  const [customMidi, setCustomMidi] = useLocalStorage('sa-custom-tuning', DEFAULT_CUSTOM_MIDI)

  const safeCustom = Array.isArray(customMidi) && customMidi.length >= 4
    ? customMidi.map(n => clampMidi(Number(n) || 40))
    : DEFAULT_CUSTOM_MIDI
  const custom = tuningFromMidi(safeCustom)

  const tuning = tuningId === CUSTOM_ID
    ? custom
    : (TUNINGS.find(t => t.id === tuningId) || STANDARD)

  return { tuning, tuningId, setTuningId, custom, customMidi: safeCustom, setCustomMidi }
}
