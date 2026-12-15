import { useEffect, useMemo, useState } from 'react'
import { computeNowPlaying } from '../lib/schedule'
import type { Channel, NowPlaying } from '../types'

/** Shared one-second clock so the guide and TV tick together. */
export function useClock(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs)
    return () => window.clearInterval(id)
  }, [intervalMs])
  return now
}

/** What a single channel is airing right now. */
export function useLiveBroadcast(channel: Channel | undefined, now: number): NowPlaying | null {
  return useMemo(() => (channel ? computeNowPlaying(channel, now) : null), [channel, now])
}

/** What every channel is airing right now, keyed by channel number. */
export function useLineupNow(channels: Channel[], now: number): Map<number, NowPlaying> {
  return useMemo(() => {
    const map = new Map<number, NowPlaying>()
    for (const channel of channels) {
      const np = computeNowPlaying(channel, now)
      if (np) map.set(channel.number, np)
    }
    return map
  }, [channels, now])
}
