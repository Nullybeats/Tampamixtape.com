import { GuideGrid } from './GuideGrid'
import { GuideList } from './GuideList'
import { useCompactGuide } from '../hooks/useCompactGuide'
import { GuidePromo } from './GuidePromo'
import type { Channel, NowPlaying, Premiere } from '../types'
import '../styles/guide.css'

interface Props {
  channels: Channel[]
  nowByChannel: Map<number, NowPlaying>
  activeNumber: number | undefined
  now: number
  onTune: (number: number) => void
  onBack: () => void
  premiere?: Premiere | null
}

/**
 * The listings channel: a second CRT on the wall showing a 1990s cable
 * guide. Promo for the tuned channel on top, a scrolling time grid below.
 * Clicking a row tunes the set.
 */
export function TvGuide({ channels, nowByChannel, activeNumber, now, onTune, onBack, premiere = null }: Props) {
  const compact = useCompactGuide()
  const active = channels.find((c) => c.number === activeNumber)
  const np = active ? nowByChannel.get(active.number) : undefined

  return (
    <section id="guide" aria-label="TV Guide" className="guide-bezel relative mx-auto mt-16 w-[min(96vw,1100px)] scroll-mt-4">
      <div className="guide-topbar">
        <h2 className="guide-topbar-title">Today&rsquo;s TV Guide</h2>
        <button type="button" className="guide-back" onClick={onBack}>
          &#9650; Back to TV
        </button>
      </div>
      <div className="guide-screen">
        {!compact && <GuidePromo channel={active} nowPlaying={np} now={now} premiere={premiere} />}
        {compact ? (
          <GuideList channels={channels} nowByChannel={nowByChannel} activeNumber={activeNumber} onTune={onTune} />
        ) : (
          <GuideGrid channels={channels} activeNumber={activeNumber} now={now} compact={compact} onTune={onTune} />
        )}
        <footer className="guide-foot">
          <span>All times Tampa local (ET)</span>
          <a href="https://tampamixtape.com" target="_blank" rel="noreferrer">
            tampamixtape.com
          </a>
        </footer>
        <span className="guide-scan" aria-hidden />
        <span className="guide-vignette" aria-hidden />
      </div>
    </section>
  )
}
