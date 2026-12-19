/// <reference types="youtube" />
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPlayer } from '../lib/youtube'
import { computeNowPlaying } from '../lib/schedule'
import type { Channel } from '../types'

/**
 * What the picture is doing.
 * - loading: a video was asked for and has not started yet
 * - blocked: the browser refused to start playback without a tap (iOS Low Power Mode, some Android browsers)
 * - error: the current video failed; the "be right back" slate is up while we skip it
 * - dead: every video on this channel failed
 */
export type PlayerStatus = 'loading' | 'playing' | 'paused' | 'blocked' | 'error' | 'dead'

export interface PlayerControls {
  /** Attach to the element the iframe should replace. */
  mountRef: React.RefObject<HTMLDivElement | null>
  ready: boolean
  status: PlayerStatus
  muted: boolean
  volume: number
  /** The viewer turned sound on during an earlier visit. */
  wantsSound: boolean
  setVolume: (v: number) => void
  setMuted: (m: boolean) => void
  /** Start playback and unmute from a user gesture (needed once per visit). */
  unmuteFromGesture: () => void
  /** Pause, or resume at the live point of the broadcast. */
  setPaused: (paused: boolean) => void
}

interface Options {
  channel: Channel | undefined
  powered: boolean
  paused: boolean
  onVideoChange?: (youtubeId: string) => void
  onError?: (code: number, youtubeId: string | undefined) => void
  onPlaying?: () => void
}

const VOLUME_KEY = 'tmtv:volume'
const SOUND_KEY = 'tmtv:sound'
/** How long the "be right back" slate shows before we move on. */
const SKIP_DELAY_MS = 1800
/** A load that has not started playing by now gets a second look. */
const WATCHDOG_MS = 12_000
/** When to decide that the browser is holding playback for a tap. */
const BLOCKED_MS = 4_000

function readNumber(key: string, fallback: number): number {
  try {
    const raw = window.localStorage.getItem(key)
    const n = raw === null ? NaN : Number(raw)
    return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : fallback
  } catch {
    return fallback
  }
}

function save(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    /* private mode */
  }
}

/**
 * Owns the single YT.Player for the TV. Re-tunes when the channel changes,
 * advances when a video ends or fails, re-syncs to the broadcast clock when the
 * tab becomes visible again, and keeps an eye on loads that never start.
 */
export function useYoutubePlayer({ channel, powered, paused, onVideoChange, onError, onPlaying }: Options): PlayerControls {
  const mountRef = useRef<HTMLDivElement | null>(null)
  const playerRef = useRef<YT.Player | null>(null)
  const channelRef = useRef<Channel | undefined>(channel)
  const activeRef = useRef(powered && !paused)
  const [ready, setReady] = useState(false)
  const [status, setStatus] = useState<PlayerStatus>('loading')
  const [muted, setMutedState] = useState(true)
  const [volume, setVolumeState] = useState(() => readNumber(VOLUME_KEY, 70))
  const volumeRef = useRef(volume)
  const [wantsSound] = useState(() => {
    try {
      return window.localStorage.getItem(SOUND_KEY) === 'on'
    } catch {
      return false
    }
  })
  const callbacks = useRef({ onVideoChange, onError, onPlaying })
  const currentIdRef = useRef<string | undefined>(undefined)
  /** Videos that failed this visit, so a skip never lands on them again. */
  const failedRef = useRef<Set<string>>(new Set())
  const watchdogRef = useRef<number | null>(null)
  const skipTimerRef = useRef<number | null>(null)
  const retriedRef = useRef(false)
  /** Playback has worked once this visit, or the viewer tapped: a video that still will not start is broken, not blocked. */
  const canPlayRef = useRef(false)

  useEffect(() => {
    callbacks.current = { onVideoChange, onError, onPlaying }
    channelRef.current = channel
    activeRef.current = powered && !paused
  })

  const clearTimers = () => {
    if (watchdogRef.current) window.clearTimeout(watchdogRef.current)
    if (skipTimerRef.current) window.clearTimeout(skipTimerRef.current)
    watchdogRef.current = null
    skipTimerRef.current = null
  }

  /** Load a video and arm the watchdog. */
  const load = useCallback((videoId: string, startSeconds: number) => {
    const player = playerRef.current
    if (!player) return
    currentIdRef.current = videoId
    setStatus('loading')
    player.loadVideoById({ videoId, startSeconds })
    callbacks.current.onVideoChange?.(videoId)
    if (!activeRef.current) player.pauseVideo()
    armWatchdog()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** Tune to whatever the current channel is airing at this instant. */
  const syncToClock = useCallback(() => {
    const ch = channelRef.current
    if (!playerRef.current || !ch) return
    const np = computeNowPlaying(ch, Date.now())
    if (!np) return
    if (failedRef.current.has(np.current.youtubeId)) {
      skipFrom(np.index)
      return
    }
    load(np.current.youtubeId, np.startSeconds)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load])

  /** Move to the first playable video after playlist index `index`. */
  const skipFrom = useCallback(
    (index: number) => {
      const ch = channelRef.current
      if (!ch) return
      const n = ch.videos.length
      for (let step = 1; step <= n; step++) {
        const v = ch.videos[(index + step) % n]
        if (!failedRef.current.has(v.youtubeId)) {
          load(v.youtubeId, 0)
          return
        }
      }
      setStatus('dead')
    },
    [load],
  )

  /** The current video cannot play: show the slate, then move on. */
  const fail = useCallback(
    (code: number) => {
      const id = currentIdRef.current
      console.warn('YouTube player error', code, id)
      callbacks.current.onError?.(code, id)
      if (id) failedRef.current.add(id)
      clearTimers()
      setStatus('error')
      skipTimerRef.current = window.setTimeout(() => {
        const ch = channelRef.current
        if (!ch) return
        const index = Math.max(0, ch.videos.findIndex((v) => v.youtubeId === id))
        skipFrom(index)
      }, SKIP_DELAY_MS)
    },
    [skipFrom],
  )

  /**
   * Two looks at a load. After a few seconds: a player that never started (or
   * that YouTube paused on its own) means the browser blocked autoplay, unless
   * something already played, in which case this video is broken. After the
   * long wait: a load still buffering gets one retry at the live point, then
   * it is skipped.
   */
  function armWatchdog() {
    if (watchdogRef.current) window.clearTimeout(watchdogRef.current)
    const check = (final: boolean) => {
      const player = playerRef.current
      if (!player || !activeRef.current || document.visibilityState !== 'visible') return
      const state = player.getPlayerState()
      if (state === YT.PlayerState.PLAYING) return
      if (state === YT.PlayerState.UNSTARTED || state === YT.PlayerState.CUED || state === YT.PlayerState.PAUSED) {
        if (!canPlayRef.current) {
          setStatus('blocked')
          // A first load can also stall before any media arrives: reload once at the live point.
          if (final && !retriedRef.current) {
            retriedRef.current = true
            syncToClock()
            return
          }
        } else if (state === YT.PlayerState.PAUSED) player.playVideo()
        else if (final) fail(-2)
        if (!final) watchdogRef.current = window.setTimeout(() => check(true), WATCHDOG_MS - BLOCKED_MS)
        return
      }
      if (!final) {
        watchdogRef.current = window.setTimeout(() => check(true), WATCHDOG_MS - BLOCKED_MS)
        return
      }
      if (!retriedRef.current) {
        retriedRef.current = true
        syncToClock()
      } else {
        fail(-1)
      }
    }
    watchdogRef.current = window.setTimeout(() => check(false), BLOCKED_MS)
  }

  // Create the player once the mount node and a channel exist. The player gets
  // its own child element: YT.Player replaces the element it is given with an
  // iframe, and destroy() swaps it back, so owning that node keeps StrictMode's
  // double-mount and real unmounts clean.
  useEffect(() => {
    const mount = mountRef.current
    const ch = channelRef.current
    if (!mount || !ch) return
    const np = computeNowPlaying(ch, Date.now())
    if (!np) return

    const host = document.createElement('div')
    host.className = 'h-full w-full'
    mount.appendChild(host)

    let cancelled = false
    let created: YT.Player | null = null
    currentIdRef.current = np.current.youtubeId

    void createPlayer(host, {
      videoId: np.current.youtubeId,
      startSeconds: np.startSeconds,
      onStateChange: (state, player) => {
            if (state === YT.PlayerState.PLAYING) {
          // YouTube turns on auto-captions for some viewers; they cover the picture and the artist card.
          try {
            const p = player as unknown as { unloadModule?: (m: string) => void; setOption?: (m: string, k: string, v: unknown) => void }
            p.setOption?.('captions', 'track', {})
            p.unloadModule?.('captions')
          } catch {
            /* not available */
          }
          retriedRef.current = false
          canPlayRef.current = true
          if (watchdogRef.current) window.clearTimeout(watchdogRef.current)
          setStatus('playing')
          callbacks.current.onPlaying?.()
        } else if (state === YT.PlayerState.PAUSED) {
          setStatus((s) => (s === 'playing' ? 'paused' : s))
        } else if (state === YT.PlayerState.ENDED) {
          // Program ended: re-deriving from the clock lands on the next one and corrects drift.
          syncToClock()
        }
      },
      // 2: bad id. 5: HTML5 error. 100: removed or private. 101/150: embedding disabled or age-gated.
      onError: (code) => fail(code),
    }).then((player) => {
      if (cancelled) {
        player.destroy()
        return
      }
      created = player
      playerRef.current = player
      player.mute()
      player.setVolume(volumeRef.current)
      player.playVideo()
      if (!activeRef.current) player.pauseVideo()
      setReady(true)
      callbacks.current.onVideoChange?.(np.current.youtubeId)
      armWatchdog()
    })

    return () => {
      cancelled = true
      clearTimers()
      if (created) created.destroy()
      playerRef.current = null
      setReady(false)
      host.remove()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channel !== undefined])

  // Re-tune when the channel changes (or its lineup is replaced).
  const lastChannelKey = useRef<string | undefined>(undefined)
  useEffect(() => {
    if (!ready || !channel) return
    const key = `${channel.number}:${channel.videos.map((v) => v.youtubeId).join(',')}`
    if (lastChannelKey.current === undefined) {
      lastChannelKey.current = key
      return
    }
    if (lastChannelKey.current === key) return
    lastChannelKey.current = key
    clearTimers()
    retriedRef.current = false
    syncToClock()
  }, [channel, ready, syncToClock])

  // Re-sync when the tab becomes visible again (browsers throttle hidden tabs).
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible' && activeRef.current) syncToClock()
    }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', onVisible)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', onVisible)
    }
  }, [syncToClock])

  // Power and pause: stop the picture; when it comes back, jump to the live point.
  const active = powered && !paused
  const wasActive = useRef(active)
  useEffect(() => {
    const player = playerRef.current
    if (!player || !ready) return
    if (active && !wasActive.current) syncToClock()
    else if (!active) {
      player.pauseVideo()
      setStatus('paused')
    }
    wasActive.current = active
  }, [active, ready, syncToClock])

  const setVolume = useCallback((v: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(v)))
    volumeRef.current = clamped
    setVolumeState(clamped)
    save(VOLUME_KEY, String(clamped))
    const player = playerRef.current
    if (!player) return
    player.setVolume(clamped)
    if (clamped > 0 && player.isMuted()) {
      player.unMute()
      setMutedState(false)
      save(SOUND_KEY, 'on')
    }
  }, [])

  const setMuted = useCallback((m: boolean) => {
    const player = playerRef.current
    setMutedState(m)
    save(SOUND_KEY, m ? 'off' : 'on')
    if (!player) return
    if (m) player.mute()
    else {
      player.unMute()
      player.setVolume(volumeRef.current)
    }
  }, [])

  const unmuteFromGesture = useCallback(() => {
    const player = playerRef.current
    if (!player) return
    // Inside the tap: start playback too, in case the browser blocked autoplay.
    if (activeRef.current && player.getPlayerState() !== YT.PlayerState.PLAYING) {
      canPlayRef.current = true
      if (status === 'blocked') syncToClock()
      player.playVideo()
      armWatchdog()
    }
    if (player.isMuted()) {
      player.unMute()
      player.setVolume(volumeRef.current)
      setMutedState(false)
      save(SOUND_KEY, 'on')
    }
  }, [status, syncToClock])

  const setPaused = useCallback((p: boolean) => {
    const player = playerRef.current
    if (!player) return
    if (p) player.pauseVideo()
    else player.playVideo()
  }, [])

  return { mountRef, ready, status, muted, volume, wantsSound, setVolume, setMuted, unmuteFromGesture, setPaused }
}
