import { CHORD_TYPES, NOTE_NAMES } from './chordUtils.js'
import { intervalsToSemitones } from './scaleUtils.js'

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']

const pcSet = xs => [...new Set(xs.map(i => ((i % 12) + 12) % 12))].sort((a, b) => a - b)

// Tried in order when a scale isn't built in thirds and the stack has no name.
const FALLBACK_ORDER = ['maj', 'min', 'dim', 'aug', 'sus4', 'sus2', 'dom7', 'min7', 'maj7', 'min7b5', 'pow']

/** The chord type whose pitch classes match exactly, or null. */
function matchChordType(intervals) {
  const want = pcSet(intervals)
  return CHORD_TYPES.find(ct => {
    const have = pcSet(ct.intervals)
    return have.length === want.length && have.every((v, i) => v === want[i])
  }) || null
}

/**
 * The best-known chord rooted on `degreePc` whose notes all lie in the scale.
 * Pentatonic and other non-tertian scales don't stack into nameable triads,
 * so rather than showing a question mark we ask what genuinely fits.
 */
function bestFittingChord(scalePcs, degreePc) {
  const fits = ivs => ivs.every(iv => scalePcs.has((degreePc + iv) % 12))

  for (const id of FALLBACK_ORDER) {
    const ct = CHORD_TYPES.find(c => c.id === id)
    if (ct && fits(pcSet(ct.intervals))) return { ct, intervals: pcSet(ct.intervals) }
  }

  // Second pass without the fifth. Dropping it is standard practice on four-note
  // chords and is what lets a pentatonic yield e.g. a 7sus4 rather than nothing.
  for (const id of FALLBACK_ORDER) {
    const ct = CHORD_TYPES.find(c => c.id === id)
    if (!ct || ct.intervals.length < 4) continue
    const noFifth = pcSet(ct.intervals).filter(iv => iv !== 7)
    if (noFifth.length >= 3 && fits(noFifth)) return { ct, intervals: noFifth }
  }
  return null
}

/**
 * The chords that live inside a scale, built by stacking its own steps.
 *
 * Unlike a lookup table this works for any scale in the collection: the
 * intervals come from the scale itself, so a raga or maqam yields whatever
 * chords it actually contains rather than being forced into major/minor.
 *
 * @param {number[]} scaleFormula  step sizes, e.g. [2,2,1,2,2,2,1]
 * @param {number}   keyRootPc     0=C … 11=B
 * @param {boolean}  sevenths      stack four notes instead of three
 */
export function buildKeyChords(scaleFormula, keyRootPc, { sevenths = false } = {}) {
  const sc = intervalsToSemitones(scaleFormula)
  const n = sc.length
  if (n < 5) return []

  const span = sevenths ? [0, 2, 4, 6] : [0, 2, 4]
  const scalePcs = new Set(sc.map(x => (keyRootPc + x) % 12))

  return sc.map((degOffset, i) => {
    const intervals = span.map(s => {
      const idx = (i + s) % n
      const octaves = Math.floor((i + s) / n)
      return sc[idx] + 12 * octaves - degOffset
    })

    const rootPc = (keyRootPc + degOffset) % 12
    const stacked = matchChordType(intervals)
    const fitted = stacked ? null : bestFittingChord(scalePcs, rootPc)
    const ct = stacked || (fitted && fitted.ct)
    const substituted = Boolean(fitted)
    const chordIntervals = stacked ? intervals : (fitted ? fitted.intervals : intervals)
    const numeral = ROMAN[i] || String(i + 1)

    // Case carries the quality, as in conventional analysis: IV major, ii minor.
    let label = numeral
    if (ct) {
      if (/^(min|min7|min9|min6|minMaj7|madd9)$/.test(ct.id)) label = numeral.toLowerCase()
      else if (ct.id === 'dim' || ct.id === 'dim7' || ct.id === 'min7b5') label = numeral.toLowerCase() + '°'
      else if (ct.id === 'aug') label = numeral + '+'
      if (sevenths && ct.id === 'dom7') label = numeral + '7'
      else if (sevenths && ct.id === 'maj7') label = numeral + 'maj7'
      else if (sevenths && /^(min7|minMaj7)$/.test(ct.id)) label = numeral.toLowerCase() + '7'
      else if (sevenths && ct.id === 'min7b5') label = numeral.toLowerCase() + 'ø7'
      else if (sevenths && ct.id === 'dim7') label = numeral.toLowerCase() + '°7'
    }

    return {
      degree: i + 1,
      label,
      rootPc,
      intervals: chordIntervals,
      chordType: ct,
      substituted,
      // Scales that aren't built in thirds produce stacks with no common name;
      // they are still playable, so show the notes rather than hiding them.
      name: ct
        ? NOTE_NAMES[rootPc] + ct.suffix
        : pcSet(chordIntervals).map(iv => NOTE_NAMES[(rootPc + iv) % 12]).join('\u2009'),
      named: Boolean(ct),
      notes: pcSet(chordIntervals).map(iv => NOTE_NAMES[(rootPc + iv) % 12]),
    }
  })
}
