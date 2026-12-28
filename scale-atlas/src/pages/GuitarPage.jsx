import { useSearchParams } from 'react-router-dom'
import TuningsPage from './TuningsPage.jsx'
import ChordsPage from './ChordsPage.jsx'
import ChartPage from './ChartPage.jsx'
import styles from './GuitarPage.module.css'

const TABS = [
  { id: 'chart',   label: 'Key chart', blurb: 'Every chord in a key, with its scale, in your tuning' },
  { id: 'chords',  label: 'Find a chord', blurb: 'Voicings for one chord in any tuning' },
  { id: 'tunings', label: 'Tunings', blurb: 'Open, modal and alternative tunings in depth' },
]

export default function GuitarPage({ scales, defaultTab = 'chart' }) {
  const [params, setParams] = useSearchParams()
  const requested = params.get('tab') || defaultTab
  const tab = TABS.some(t => t.id === requested) ? requested : 'chart'
  const active = TABS.find(t => t.id === tab)

  return (
    <div className={styles.page}>
      <div className="container">
        <header className={styles.header}>
          <h1 className={styles.title}>Guitar</h1>
          <p className={styles.subtitle}>{active.blurb}</p>
        </header>

        <div className={styles.tabs} role="tablist" aria-label="Guitar tools">
          {TABS.map(t => (
            <button
              key={t.id}
              role="tab"
              aria-selected={t.id === tab}
              className={`${styles.tab} ${t.id === tab ? styles.tabActive : ''}`}
              onClick={() => setParams(t.id === 'chart' ? {} : { tab: t.id }, { replace: true })}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className={styles.panel}>
          {tab === 'chart'   && <ChartPage scales={scales} />}
          {tab === 'chords'  && <ChordsPage embedded />}
          {tab === 'tunings' && <TuningsPage scales={scales} embedded />}
        </div>
      </div>
    </div>
  )
}
