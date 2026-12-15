import { useCallback, useMemo, useRef, useState } from 'react'
import { NeonSign } from './components/NeonSign'
import { PosterWall } from './components/PosterWall'
import { Remote } from './components/Remote'
import { Room } from './components/Room'
import { TvGuide } from './components/TvGuide'
import { TvHardware } from './components/TvHardware'
import { VhsShelf } from './components/VhsShelf'
import { TvProvider } from './context/TvContext'
import { useChannels } from './hooks/useChannels'
import { usePremiere } from './hooks/usePremiere'
import type { Channel } from './types'
import { useClock, useLineupNow } from './hooks/useLiveBroadcast'

const STORAGE_KEY = 'tmtv:channel'
/** Channel number the premiere airs on. */
export const PREMIERE_CHANNEL = 1

function readSavedChannel(): number | undefined {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw ? Number(raw) : undefined
  } catch {
    return undefined
  }
}

export default function App() {
  const { channels: curated, source } = useChannels()
  const premiere = usePremiere()
  const now = useClock(1000)
  const tvRef = useRef<HTMLDivElement>(null)
  const [requestedNumber, setActiveNumber] = useState<number | undefined>(readSavedChannel)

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

  // The channel actually shown: the premiere while it airs, else the requested one if it exists, else the first.
  const activeNumber = premiereLive
    ? PREMIERE_CHANNEL
    : curated.some((c) => c.number === requestedNumber)
      ? requestedNumber
      : curated[0]?.number

  const tune = useCallback((number: number) => {
    setActiveNumber(number)
    try {
      window.localStorage.setItem(STORAGE_KEY, String(number))
    } catch {
      /* ignore */
    }
  }, [])

  const tuneFromGuide = useCallback(
    (number: number) => {
      tune(number)
      tvRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    },
    [tune],
  )

  return (
    <TvProvider channels={channels} activeNumber={activeNumber} onTune={tune} locked={premiereLive} premiere={premiere}>
      <Room>
        <div className="pb-24">
          <main>
            <h1 className="sr-only">Tampa Mixtape TV: live channels of Tampa Bay music videos</h1>

            {/* The set fills the first screen. Only small things hang at the edges. */}
            <section className="hero relative flex min-h-[100svh] flex-col items-center justify-center px-3 pb-24 pt-16 md:pt-10">
              <div className="hero-neon absolute left-[max(10px,2vw)] top-[max(8px,1.5vh)] z-20">
                <NeonSign />
              </div>
              <div className="hero-posters absolute right-[max(8px,1.2vw)] top-[max(10px,3vh)] z-20 hidden lg:block">
                <PosterWall variant="side" />
              </div>

              <TvHardware ref={tvRef} className="hero-tv" />

              <a href="#guide" className="guide-pill absolute bottom-[max(14px,3vh)] max-md:bottom-16 left-1/2 z-20 -translate-x-1/2 font-led" aria-label="Scroll to today's TV guide">
                <span aria-hidden className="guide-pill-dot" /> Today&rsquo;s TV Guide <span aria-hidden>&#9660;</span>
              </a>
            </section>

            {/* Tape shelf under the set doubles as a channel picker */}
            <VhsShelf nowByChannel={nowByChannel} className="mx-auto mt-6 w-[min(96vw,900px)]" />

            {/* Posters move under the shelf on screens too narrow for the side wall */}
            <PosterWall className="mx-auto mt-12 w-[min(96vw,900px)] lg:hidden" />

            <p className="room-caption mx-auto mt-8 max-w-xl px-4 text-center font-print text-sm italic text-white/50">
              Everyone watching sees the same thing at the same moment. Turn the dial, grab a tape, or pick a show from the guide below.
            </p>

            <TvGuide channels={channels} nowByChannel={nowByChannel} activeNumber={activeNumber} now={now} onTune={tuneFromGuide} premiere={premiere} />
          </main>

          <footer className="mx-auto mt-10 w-[min(96vw,1100px)] text-center font-led text-sm tracking-widest text-white/30">
            <span className="hidden md:block">&uarr;&darr; channel &middot; &larr;&rarr; volume &middot; M mute &middot; P power &middot; L lights</span>
            Video courtesy of the artists via YouTube &middot; Lineup {source === 'api' ? 'curated live' : 'from the bundled schedule'} &middot;{' '}
            <a href="https://tampamixtape.com" className="hover:text-coral">tampamixtape.com</a>
          </footer>
        </div>
        <Remote />
      </Room>
    </TvProvider>
  )
}
