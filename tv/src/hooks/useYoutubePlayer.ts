/// <reference types="youtube" />
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPlayer } from '../lib/youtube'
import { computeNowPlaying } from '../lib/schedule'
import type { Channel } from '../types'

export interface PlayerControls {
  /** Attach to the element the iframe should replace. */
  mountRef: React.RefObject<HTMLDivElement | null>
  ready: boolean
  muted: boolean
  volume: number
  setVolume: (v: number) => void
  setMuted: (m: boolean) => void
  /** Unmute from a user gesture. No-op if already unmuted. */
  unmuteFromGesture: () => void
  /** Pause/resume without touching the schedule (power switch). */
  setPaused: (paused: boolean) => void
}

interface Options {
  channel: Channel | undefined
  powered: boolean
  onVideoChange?: (youtubeId: string) => void
}

/**
 * Owns the single YT.Player for the TV. Re-tunes when the channel changes,
 * advances to the next video when one ends, and re-syncs to the broadcast
 * clock when the tab becomes visible again.
 */
export function useYoutubePlayer({ channel, powered, onVideoChange }: Options): PlayerControls {
  const mountRef = useRef<HTMLDivElement | null>(null)
  const playerRef = useRef<YT.Player | null>(null)
  const channelRef = useRef<Channel | undefined>(channel)
  const poweredRef = useRef(powered)
  const [ready, setReady] = useState(false)
  const [muted, setMutedState] = useState(true)
  const [volume, setVolumeState] = useState(70)
  const volumeRef = useRef(70)
  const onVideoChangeRef = useRef(onVideoChange)

  // Keep the latest props visible to the player callbacks without re-creating them.
  useEffect(() => {
    onVideoChangeRef.current = onVideoChange
    channelRef.current = channel
    poweredRef.current = powered
  })

  /** Tune to whatever the current channel is airing at this instant. */
  const syncToClock = useCallback(() => {
    const player = playerRef.current
    const ch = channelRef.current
    if (!player || !ch) return
    const np = computeNowPlaying(ch, Date.now())
    if (!np) return
    player.loadVideoById({ videoId: np.current.youtubeId, startSeconds: np.startSeconds })
    onVideoChangeRef.current?.(np.current.youtubeId)
    if (!poweredRef.current) player.pauseVideo()
  }, [])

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

    const advance = (player: YT.Player, fromStart: boolean) => {
      const current = channelRef.current
      if (!current) return
      const next = computeNowPlaying(current, Date.now())
      if (!next) return
      const target = fromStart ? next.next : next.current
      const startSeconds = fromStart ? 0 : next.startSeconds < 2 ? 0 : next.startSeconds
      player.loadVideoById({ videoId: target.youtubeId, startSeconds })
      onVideoChangeRef.current?.(target.youtubeId)
    }

    void createPlayer(host, {
      videoId: np.current.youtubeId,
      startSeconds: np.startSeconds,
      onStateChange: (state, player) => {
        // Program ended: move to the next one at 0:00. Re-deriving from the
        // clock lands on the same video and also corrects accumulated drift.
        if (state === YT.PlayerState.ENDED) advance(player, false)
      },
      onError: (code) => {
        // 100: removed. 101/150: embedding disabled. Skip ahead to keep the channel alive.
        console.warn('YouTube player error', code)
        const player = playerRef.current
        const current = channelRef.current
        if (player && current && current.videos.length > 1) advance(player, true)
      },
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
      if (!poweredRef.current) player.pauseVideo()
      setReady(true)
      onVideoChangeRef.current?.(np.current.youtubeId)
    })

    return () => {
      cancelled = true
      if (created) created.destroy()
      playerRef.current = null
      setReady(false)
      host.remove()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channel !== undefined])

  // Re-tune when the channel changes.
  const lastChannelNumber = useRef<number | undefined>(channel?.number)
  useEffect(() => {
    if (!ready || !channel) return
    if (lastChannelNumber.current === channel.number) return
    lastChannelNumber.current = channel.number
    syncToClock()
  }, [channel, ready, syncToClock])

  // Re-sync when the tab becomes visible again (browsers throttle hidden tabs).
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible' && poweredRef.current) syncToClock()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [syncToClock])

  // Power switch: pause while off, re-sync to the live clock when turned back on.
  const wasPowered = useRef(powered)
  useEffect(() => {
    const player = playerRef.current
    if (!player || !ready) return
    if (powered && !wasPowered.current) syncToClock()
    if (!powered) player.pauseVideo()
    else player.playVideo()
    wasPowered.current = powered
  }, [powered, ready, syncToClock])

  const setVolume = useCallback((v: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(v)))
    volumeRef.current = clamped
    setVolumeState(clamped)
    const player = playerRef.current
    if (!player) return
    player.setVolume(clamped)
    if (clamped > 0 && player.isMuted()) {
      player.unMute()
      setMutedState(false)
    }
  }, [])

  const setMuted = useCallback((m: boolean) => {
    const player = playerRef.current
    setMutedState(m)
    if (!player) return
    if (m) player.mute()
    else {
      player.unMute()
      player.setVolume(volumeRef.current)
    }
  }, [])

  const unmuteFromGesture = useCallback(() => {
    const player = playerRef.current
    if (!player || !player.isMuted()) return
    player.unMute()
    player.setVolume(volumeRef.current)
    setMutedState(false)
  }, [])

  const setPaused = useCallback((paused: boolean) => {
    const player = playerRef.current
    if (!player) return
    if (paused) player.pauseVideo()
    else player.playVideo()
  }, [])

  return { mountRef, ready, muted, volume, setVolume, setMuted, unmuteFromGesture, setPaused }
}
