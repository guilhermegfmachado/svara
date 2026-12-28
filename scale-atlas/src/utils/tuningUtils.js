import { TUNINGS } from '../data/tunings.js'

export const CHROMATIC = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

export const CUSTOM_ID = 'custom'

/** Playable range for a fretted string instrument: B0 up to C6. */
export const MIN_MIDI = 23
export const MAX_MIDI = 84

export const MIN_STRINGS = 4
export const MAX_STRINGS = 8

/** 40 -> 'E2' */
export function midiToName(midi) {
  return CHROMATIC[((midi % 12) + 12) % 12] + Math.floor(midi / 12 - 1)
}

/** 'E2' | 'Eb2' | 'F#1' -> 40. Returns null when unparseable. */
export function nameToMidi(name) {
  const m = /^([A-Ga-g])([#b♯♭]?)(-?\d+)$/.exec(String(name).trim())
  if (!m) return null
  const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1].toUpperCase()]
  const accidental = m[2] === '#' || m[2] === '♯' ? 1 : (m[2] === 'b' || m[2] === '♭' ? -1 : 0)
  return (Number(m[3]) + 1) * 12 + base + accidental
}

export const clampMidi = n => Math.max(MIN_MIDI, Math.min(MAX_MIDI, n))

/** Build a tuning object from MIDI values (low -> high). */
export function tuningFromMidi(midi, name = 'Custom') {
  return {
    id: CUSTOM_ID,
    name,
    category: 'Custom',
    midi: [...midi],
    strings: midi.map(midiToName),
  }
}

export const DEFAULT_CUSTOM_MIDI = [40, 45, 50, 55, 59, 64] // E2 A2 D3 G3 B3 E4

/**
 * Resize a tuning, keeping existing strings. Added strings continue the
 * interval pattern at the low end, which is how extended-range guitars are
 * actually built (a 7-string adds a low B below standard, not a high one).
 */
export function resizeTuning(midi, count) {
  if (count === midi.length) return [...midi]
  if (count < midi.length) return midi.slice(midi.length - count)
  const out = [...midi]
  while (out.length < count) {
    const step = out.length >= 2 ? out[1] - out[0] : 5
    out.unshift(clampMidi(out[0] - (step > 0 ? step : 5)))
  }
  return out
}

/** Preset tunings plus the user's custom one, for a picker. */
export function allTunings(custom) {
  return custom ? [...TUNINGS, custom] : [...TUNINGS]
}

export function groupByCategory(tunings) {
  return tunings.reduce((acc, t) => {
    ;(acc[t.category] = acc[t.category] || []).push(t)
    return acc
  }, {})
}
