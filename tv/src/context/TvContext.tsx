import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useYoutubePlayer, type PlayerControls } from '../hooks/useYoutubePlayer'
import { track, type TuneVia } from '../lib/analytics'
import * as sfx from '../lib/sfx'
import { daylightAt, type Daylight } from '../lib/daylight'
import type { Channel, Premiere } from '../types'

export const STATIC_MS = 300

export interface TvState {
  channels: Channel[]
  channel: Channel | undefined
  activeNumber: number | undefined
  /** Tune to a channel number (plays the dial click + static). */
  tune: (number: number, via?: TuneVia) => void
  /** Step up/down through the lineup. */
  step: (delta: number, via?: TuneVia) => void
  powered: boolean
  togglePower: () => void
  /** Picture paused by the viewer; resuming jumps back to the live point. */
  paused: boolean
  togglePause: () => void
  volume: number
  setVolume: (v: number) => void
  muted: boolean
  toggleMute: () => void
  /** True once the viewer has interacted and sound is allowed. */
  interacted: boolean
  unmuteFromGesture: () => void
  /** Static burst in progress (channel change). */
  burst: boolean
  /** Channel badge visible on screen. */
  badge: boolean
  /** A premiere is airing: the dial is locked to it. */
  locked: boolean
  /** The scheduled or airing premiere, if any. */
  premiere: Premiere | null
  /** Room lights follow the sun over Tampa (true) or are switched off (false). */
  lights: boolean
  toggleLights: () => void
  /** Time of day in Tampa right now. */
  daylight: Daylight
  /** What the room looks like: the time of day, or night when the lights are off. */
  scene: Daylight
  /** Bigger set, room dressing hidden. */
  theater: boolean
  toggleTheater: () => void
  /** Scanlines and vignette off. */
  cleanPicture: boolean
  toggleCleanPicture: () => void
  /** Element fullscreen is available in this browser. */
  canFullscreen: boolean
  fullscreen: boolean
  toggleFullscreen: () => void
  /** Register the element that goes fullscreen (the picture). */
  fullscreenRef: React.RefObject<HTMLDivElement | null>
  player: PlayerControls
}

const TvContext = createContext<TvState | null>(null)

interface ProviderProps {
  channels: Channel[]
  activeNumber: number | undefined
  onTune: (number: number) => void
  locked?: boolean
  premiere?: Premiere | null
  children: ReactNode
}

function readFlag(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === '1'
  } catch {
    return false
  }
}

function writeFlag(key: string, on: boolean) {
  try {
    window.localStorage.setItem(key, on ? '1' : '0')
  } catch {
    /* ignore */
  }
}

export function TvProvider({ channels, activeNumber, onTune, locked = false, premiere = null, children }: ProviderProps) {
  const channel = channels.find((c) => c.number === activeNumber)
  const [powered, setPowered] = useState(true)
  const [paused, setPaused] = useState(false)
  const [burst, setBurst] = useState(false)
  const [badge, setBadge] = useState(true)
  const [interacted, setInteracted] = useState(false)
  const [lights, setLights] = useState(() => {
    try {
      return window.localStorage.getItem('tmtv:lights') !== 'off'
    } catch {
      return true
    }
  })
  // ?light=golden previews a time of day (for reviewing the room); otherwise follow the clock.
  const forcedLight = useMemo(() => {
    const q = new URLSearchParams(window.location.search).get('light')
    return q && ['morning', 'afternoon', 'golden', 'evening', 'night'].includes(q) ? (q as Daylight) : null
  }, [])
  const [daylight, setDaylight] = useState<Daylight>(() => forcedLight ?? daylightAt(Date.now()))
  useEffect(() => {
    if (forcedLight) return
    const id = window.setInterval(() => setDaylight(daylightAt(Date.now())), 60_000)
    return () => window.clearInterval(id)
  }, [forcedLight])
  const [theater, setTheater] = useState(() => readFlag('tmtv:theater'))
  const [cleanPicture, setCleanPicture] = useState(() => readFlag('tmtv:clean'))
  const [fullscreen, setFullscreen] = useState(false)
  const fullscreenRef = useRef<HTMLDivElement | null>(null)
  const canFullscreen = typeof document !== 'undefined' && Boolean(document.fullscreenEnabled)
  const burstTimer = useRef<number | null>(null)
  const badgeTimer = useRef<number | null>(null)
  const startedRef = useRef(false)

  const player = useYoutubePlayer({
    channel,
    powered,
    paused,
    onError: (code, youtubeId) => track('tv_playback_error', { code, youtubeId, channel: channel?.number }),
    onPlaying: () => {
      if (startedRef.current) return
      startedRef.current = true
      track('tv_playback_started', { channel: channel?.number })
    },
  })

  const flashStatic = useCallback(() => {
    setBurst(true)
    if (burstTimer.current) window.clearTimeout(burstTimer.current)
    burstTimer.current = window.setTimeout(() => setBurst(false), STATIC_MS)
  }, [])

  const showBadge = useCallback(() => {
    setBadge(true)
    if (badgeTimer.current) window.clearTimeout(badgeTimer.current)
    badgeTimer.current = window.setTimeout(() => setBadge(false), 3500)
  }, [])

  useEffect(() => {
    badgeTimer.current = window.setTimeout(() => setBadge(false), 3500)
    return () => {
      if (burstTimer.current) window.clearTimeout(burstTimer.current)
      if (badgeTimer.current) window.clearTimeout(badgeTimer.current)
    }
  }, [])

  const unmuteFromGesture = useCallback(() => {
    sfx.unlock()
    player.unmuteFromGesture()
    if (!interacted) {
      setInteracted(true)
      track('tv_sound_enabled', { channel: activeNumber })
    }
  }, [interacted, player, activeNumber])

  const tune = useCallback(
    (number: number, via: TuneVia = 'set') => {
      if (number === activeNumber || !channels.some((c) => c.number === number)) return
      sfx.unlock()
      if (locked) {
        // Premiere in progress: the set stays put.
        sfx.softClick()
        showBadge()
        return
      }
      sfx.dialClick()
      if (powered) sfx.staticBurst(STATIC_MS)
      flashStatic()
      showBadge()
      setPaused(false)
      onTune(number)
      track('tv_channel_changed', { from: activeNumber, to: number, via })
    },
    [activeNumber, channels, powered, locked, flashStatic, showBadge, onTune],
  )

  const step = useCallback(
    (delta: number, via: TuneVia = 'set') => {
      if (channels.length === 0) return
      const idx = Math.max(0, channels.findIndex((c) => c.number === activeNumber))
      const next = channels[(idx + delta + channels.length) % channels.length]
      tune(next.number, via)
    },
    [channels, activeNumber, tune],
  )

  // The moment a premiere takes over (or releases), the set snaps like a channel change.
  const lockedBefore = useRef(locked)
  useEffect(() => {
    if (lockedBefore.current !== locked) {
      lockedBefore.current = locked
      sfx.staticBurst(STATIC_MS)
      flashStatic()
      showBadge()
    }
  }, [locked, flashStatic, showBadge])

  const togglePower = useCallback(() => {
    sfx.unlock()
    sfx.softClick()
    sfx.powerSound(!powered)
    setPowered((p) => !p)
    setPaused(false)
    if (!powered) showBadge()
  }, [powered, showBadge])

  const togglePause = useCallback(() => {
    sfx.softClick()
    setPaused((p) => !p)
  }, [])

  const toggleMute = useCallback(() => {
    sfx.softClick()
    setInteracted(true)
    player.setMuted(!player.muted)
  }, [player])

  const setVolume = useCallback(
    (v: number) => {
      setInteracted(true)
      player.setVolume(v)
    },
    [player],
  )

  const toggleLights = useCallback(() => {
    sfx.softClick()
    setLights((l) => {
      try {
        window.localStorage.setItem('tmtv:lights', l ? 'off' : 'auto')
      } catch {
        /* ignore */
      }
      return !l
    })
  }, [])

  const toggleTheater = useCallback(() => {
    setTheater((t) => {
      writeFlag('tmtv:theater', !t)
      if (!t) track('tv_theater', { on: true })
      return !t
    })
  }, [])

  const toggleCleanPicture = useCallback(() => {
    setCleanPicture((c) => {
      writeFlag('tmtv:clean', !c)
      return !c
    })
  }, [])

  const toggleFullscreen = useCallback(() => {
    const el = fullscreenRef.current
    if (!el || !document.fullscreenEnabled) return
    if (document.fullscreenElement) void document.exitFullscreen()
    else {
      void el.requestFullscreen().catch(() => {})
      track('tv_fullscreen', { channel: activeNumber })
    }
  }, [activeNumber])

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  // Keyboard: ↑/↓ or digits change channel, ←/→ volume, space pause, m mute,
  // p power, l lights, f fullscreen, g guide, t theater.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (target && (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable)) return
      // Space and Enter keep activating whatever button or link has focus.
      const onControl = target && target.closest('button, a, [role="slider"], [role="button"]')
      switch (e.key) {
        case 'ArrowUp':
        case 'PageUp':
          e.preventDefault()
          step(1, 'key')
          break
        case 'ArrowDown':
        case 'PageDown':
          e.preventDefault()
          step(-1, 'key')
          break
        case 'ArrowRight':
          if (onControl) return
          e.preventDefault()
          setVolume(player.volume + 5)
          break
        case 'ArrowLeft':
          if (onControl) return
          e.preventDefault()
          setVolume(player.volume - 5)
          break
        case ' ':
          if (onControl) return
          e.preventDefault()
          togglePause()
          break
        case 'm':
        case 'M':
          toggleMute()
          break
        case 'p':
        case 'P':
          togglePower()
          break
        case 'l':
        case 'L':
          toggleLights()
          break
        case 'f':
        case 'F':
          toggleFullscreen()
          break
        case 't':
        case 'T':
          toggleTheater()
          break
        case 'g':
        case 'G':
          document.getElementById('guide')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          track('tv_guide_opened', { via: 'key' })
          break
        default:
          if (/^[0-9]$/.test(e.key)) tune(Number(e.key), 'key')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [step, setVolume, toggleMute, togglePower, togglePause, toggleLights, toggleFullscreen, toggleTheater, tune, player.volume])

  const value = useMemo<TvState>(
    () => ({
      channels,
      channel,
      activeNumber,
      tune,
      step,
      powered,
      togglePower,
      paused,
      togglePause,
      volume: player.volume,
      setVolume,
      muted: player.muted,
      toggleMute,
      interacted,
      unmuteFromGesture,
      burst,
      badge,
      locked,
      premiere,
      lights,
      toggleLights,
      daylight,
      scene: lights ? daylight : 'night',
      theater,
      toggleTheater,
      cleanPicture,
      toggleCleanPicture,
      canFullscreen,
      fullscreen,
      toggleFullscreen,
      fullscreenRef,
      player,
    }),
    [channels, channel, activeNumber, tune, step, powered, togglePower, paused, togglePause, player, setVolume, toggleMute, interacted, unmuteFromGesture, burst, badge, locked, premiere, lights, toggleLights, daylight, theater, toggleTheater, cleanPicture, toggleCleanPicture, canFullscreen, fullscreen, toggleFullscreen],
  )

  return <TvContext.Provider value={value}>{children}</TvContext.Provider>
}

export function useTv(): TvState {
  const ctx = useContext(TvContext)
  if (!ctx) throw new Error('useTv must be used inside <TvProvider>')
  return ctx
}
