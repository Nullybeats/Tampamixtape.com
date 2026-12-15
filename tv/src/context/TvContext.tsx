import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useYoutubePlayer, type PlayerControls } from '../hooks/useYoutubePlayer'
import * as sfx from '../lib/sfx'
import type { Channel, Premiere } from '../types'

export const STATIC_MS = 300

export interface TvState {
  channels: Channel[]
  channel: Channel | undefined
  activeNumber: number | undefined
  /** Tune to a channel number (plays the dial click + static). */
  tune: (number: number) => void
  /** Step up/down through the lineup. */
  step: (delta: number) => void
  powered: boolean
  togglePower: () => void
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
  /** Room lamp/neon on. */
  lights: boolean
  toggleLights: () => void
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

export function TvProvider({ channels, activeNumber, onTune, locked = false, premiere = null, children }: ProviderProps) {
  const channel = channels.find((c) => c.number === activeNumber)
  const [powered, setPowered] = useState(true)
  const [burst, setBurst] = useState(false)
  const [badge, setBadge] = useState(true)
  const [interacted, setInteracted] = useState(false)
  const [lights, setLights] = useState(true)
  const burstTimer = useRef<number | null>(null)
  const badgeTimer = useRef<number | null>(null)

  const player = useYoutubePlayer({ channel, powered })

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
    if (!interacted) {
      setInteracted(true)
      player.unmuteFromGesture()
    }
  }, [interacted, player])

  const tune = useCallback(
    (number: number) => {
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
      onTune(number)
    },
    [activeNumber, channels, powered, locked, flashStatic, showBadge, onTune],
  )

  const step = useCallback(
    (delta: number) => {
      if (channels.length === 0) return
      const idx = Math.max(0, channels.findIndex((c) => c.number === activeNumber))
      const next = channels[(idx + delta + channels.length) % channels.length]
      tune(next.number)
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
    if (!powered) showBadge()
  }, [powered, showBadge])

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
    setLights((l) => !l)
  }, [])

  // Keyboard: ↑/↓ or digits change channel, ←/→ volume, m mute, p power, l lights.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      switch (e.key) {
        case 'ArrowUp':
        case 'PageUp':
          e.preventDefault()
          step(1)
          break
        case 'ArrowDown':
        case 'PageDown':
          e.preventDefault()
          step(-1)
          break
        case 'ArrowRight':
          e.preventDefault()
          setVolume(player.volume + 5)
          break
        case 'ArrowLeft':
          e.preventDefault()
          setVolume(player.volume - 5)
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
        default:
          if (/^[0-9]$/.test(e.key)) tune(Number(e.key))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [step, setVolume, toggleMute, togglePower, toggleLights, tune, player.volume])

  const value = useMemo<TvState>(
    () => ({
      channels,
      channel,
      activeNumber,
      tune,
      step,
      powered,
      togglePower,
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
      player,
    }),
    [channels, channel, activeNumber, tune, step, powered, togglePower, player, setVolume, toggleMute, interacted, unmuteFromGesture, burst, badge, locked, premiere, lights, toggleLights],
  )

  return <TvContext.Provider value={value}>{children}</TvContext.Provider>
}

export function useTv(): TvState {
  const ctx = useContext(TvContext)
  if (!ctx) throw new Error('useTv must be used inside <TvProvider>')
  return ctx
}
