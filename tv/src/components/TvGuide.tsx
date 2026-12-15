import { GuideGrid } from './GuideGrid'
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
  premiere?: Premiere | null
}

/**
 * The listings channel: a second CRT on the wall showing a 1990s cable
 * guide. Promo for the tuned channel on top, a scrolling time grid below.
 * Clicking a row tunes the set.
 */
export function TvGuide({ channels, nowByChannel, activeNumber, now, onTune, premiere = null }: Props) {
  const compact = useCompactGuide()
  const active = channels.find((c) => c.number === activeNumber)
  const np = active ? nowByChannel.get(active.number) : undefined

  return (
    <section id="guide" aria-label="TV Guide" className="guide-bezel relative mx-auto mt-16 w-[min(96vw,1100px)]">
      <div className="guide-screen">
        <GuidePromo channel={active} nowPlaying={np} now={now} premiere={premiere} />
        <GuideGrid channels={channels} activeNumber={activeNumber} now={now} compact={compact} onTune={onTune} />
        <footer className="guide-foot">
          <span>TAMPA MIXTAPE TV · ALL TIMES LOCAL</span>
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
