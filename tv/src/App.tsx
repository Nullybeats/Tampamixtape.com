import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { NeonSign } from './components/NeonSign'
import { NowPlayingCard } from './components/NowPlayingCard'
import { StationId } from './components/StationId'
import { ShortcutsHelp } from './components/ShortcutsHelp'
import { PosterWall } from './components/PosterWall'
import { Remote } from './components/Remote'
import { Room } from './components/Room'
import { TvGuide } from './components/TvGuide'
import { TvHardware } from './components/TvHardware'
import { VhsShelf } from './components/VhsShelf'
import { TvProvider, useTv } from './context/TvContext'
import { useCompactGuide } from './hooks/useCompactGuide'
import { initAnalytics, track } from './lib/analytics'
import { useChannels } from './hooks/useChannels'
import { usePremiere } from './hooks/usePremiere'
import type { Channel } from './types'
import { useClock, useLineupNow } from './hooks/useLiveBroadcast'

const STORAGE_KEY = 'tmtv:channel'
/** Channel number the premiere airs on. */
export const PREMIERE_CHANNEL = 1

/** A ?ch=N link wins over the channel this browser watched last. */
function readStartChannel(): number | undefined {
  const fromLink = Number(new URLSearchParams(window.location.search).get('ch'))
  if (Number.isInteger(fromLink) && fromLink > 0) return fromLink
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw ? Number(raw) : undefined
  } catch {
    return undefined
  }
}

/** Keep the address bar on the channel being watched, so copying it shares that channel. */
function writeChannelToUrl(number: number) {
  try {
    const url = new URL(window.location.href)
    url.searchParams.set('ch', String(number))
    window.history.replaceState(null, '', url)
  } catch {
    /* ignore */
  }
}

export default function App() {
  const { channels: curated, source } = useChannels()
  const premiere = usePremiere()
  const now = useClock(1000)
  const tvRef = useRef<HTMLDivElement>(null)
  const [requestedNumber, setActiveNumber] = useState<number | undefined>(readStartChannel)

  // While a premiere airs, channel 1 exists and carries it, timed from its start.
  const premiereLive = premiere !== null && now >= premiere.startsAtMs && now < premiere.endsAtMs
  const channels = useMemo<Channel[]>(() => {
    if (!premiereLive || !premiere) return curated
    const live: Channel = {
      number: PREMIERE_CHANNEL,
      name: 'Premiere',
      shortName: 'PREMIERE',
      description: premiere.artistName ? `${premiere.artistName} premieres "${premiere.title}"` : premiere.title,
      epochMs: premiere.startsAtMs,
      videos: [{ youtubeId: premiere.youtubeId, title: premiere.artistName ? `${premiere.artistName} — ${premiere.title}` : premiere.title, durationSeconds: premiere.durationSeconds }],
    }
    return [live, ...curated.filter((c) => c.number !== PREMIERE_CHANNEL)]
  }, [curated, premiere, premiereLive])
  const nowByChannel = useLineupNow(channels, now)
  const activeNumberRef = useRef<number | undefined>(undefined)

  // The channel actually shown: the premiere while it airs, else the requested one if it exists, else the first.
  const activeNumber = premiereLive
    ? PREMIERE_CHANNEL
    : curated.some((c) => c.number === requestedNumber)
      ? requestedNumber
      : curated[0]?.number
  useEffect(() => {
    activeNumberRef.current = activeNumber
  })

  const tune = useCallback((number: number) => {
    setActiveNumber(number)
    writeChannelToUrl(number)
    try {
      window.localStorage.setItem(STORAGE_KEY, String(number))
    } catch {
      /* ignore */
    }
  }, [])

  useEffect(() => {
    initAnalytics()
    const fromLink = new URLSearchParams(window.location.search).has('ch')
    track('tv_view', { via_link: fromLink })
  }, [])

  // Session length: a heartbeat every five minutes while the tab is visible.
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') track('tv_heartbeat', { channel: activeNumberRef.current })
    }, 5 * 60_000)
    return () => window.clearInterval(id)
  }, [])

  return (
    <TvProvider channels={channels} activeNumber={activeNumber} onTune={tune} locked={premiereLive} premiere={premiere}>
      <Station channels={channels} nowByChannel={nowByChannel} activeNumber={activeNumber} now={now} premiere={premiere} source={source} tvRef={tvRef} />
    </TvProvider>
  )
}

interface StationProps {
  channels: Channel[]
  nowByChannel: ReturnType<typeof useLineupNow>
  activeNumber: number | undefined
  now: number
  premiere: ReturnType<typeof usePremiere>
  source: 'api' | 'seed'
  tvRef: React.RefObject<HTMLDivElement | null>
}

/** Everything inside the provider, so the layout can read theater mode and tune with a source. */
function Station({ channels, nowByChannel, activeNumber, now, premiere, source, tvRef }: StationProps) {
  const tv = useTv()
  const compact = useCompactGuide()
  const np = activeNumber !== undefined ? nowByChannel.get(activeNumber) : undefined

  const tuneFromGuide = useCallback(
    (number: number) => {
      tv.tune(number, 'guide')
      tvRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    },
    [tv, tvRef],
  )

  const openGuide = useCallback(() => {
    document.getElementById('guide')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    track('tv_guide_opened', { via: 'button' })
  }, [])

  const backToTv = useCallback(() => {
    tvRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [tvRef])

  return (
    <Room>
      <div className={`pb-24 ${tv.theater ? 'is-theater' : ''}`}>
        <main>
          <h1 className="sr-only">Tampa Mixtape TV: Tampa Bay's music television network. Always on, always local.</h1>

          {/* The set fills the first screen. Only small things hang at the edges. */}
          <section className="hero relative flex min-h-[100svh] flex-col items-center justify-center px-3 pb-6 pt-4 md:pt-6">
            <div className="hero-neon z-20 md:absolute md:left-[max(10px,2vw)] md:top-[max(8px,1.5vh)]">
              <NeonSign />
              <StationId />
            </div>
            <div className="hero-posters absolute right-[max(8px,1.2vw)] top-[max(10px,3vh)] z-20 hidden lg:block">
              <PosterWall variant="side" />
            </div>

            <TvHardware ref={tvRef} className="hero-tv" nowPlaying={np} />

            <div className="hero-np relative z-20 mx-auto mt-3 w-full">
              <NowPlayingCard nowPlaying={np} now={now} onOpenGuide={openGuide} />
            </div>
          </section>

          {/* Tape shelf under the set doubles as a channel picker */}
          <VhsShelf nowByChannel={nowByChannel} className="hero-extra mx-auto mt-6 w-[min(96vw,900px)]" />

          {/* Posters move under the shelf on screens too narrow for the side wall */}
          <PosterWall className="hero-extra mx-auto mt-12 w-[min(96vw,900px)] lg:hidden" />

          <TvGuide channels={channels} nowByChannel={nowByChannel} activeNumber={activeNumber} now={now} onTune={tuneFromGuide} onBack={backToTv} premiere={premiere} />
        </main>

        <footer className="site-foot mx-auto mt-10 w-[min(96vw,1100px)] text-center text-sm">
          {!compact && <ShortcutsHelp />}
          <p className="mt-3">
            Video courtesy of the artists via YouTube &middot; Lineup {source === 'api' ? 'curated live' : 'from the bundled schedule'} &middot;{' '}
            <a href="https://www.tampamixtape.com" className="underline-offset-2 hover:underline">
              tampamixtape.com
            </a>
          </p>
        </footer>
      </div>
      {!compact && <Remote />}
    </Room>
  )
}
