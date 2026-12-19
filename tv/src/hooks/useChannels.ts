import { useEffect, useState } from 'react'
import seed from '../data/channels.json'
import type { Channel, ChannelLineup } from '../types'

const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '')

function sanitize(lineup: unknown): Channel[] {
  const raw = (lineup as Partial<ChannelLineup>)?.channels
  if (!Array.isArray(raw)) return []
  return raw
    .filter((c) => c && typeof c.number === 'number' && Array.isArray(c.videos) && c.videos.length > 0)
    .map((c) => ({
      number: c.number,
      name: String(c.name ?? `Channel ${c.number}`),
      description: String(c.description ?? ''),
      videos: c.videos
        .filter((v) => v && typeof v.youtubeId === 'string' && Number(v.durationSeconds) > 0)
        .map((v) => ({
          youtubeId: v.youtubeId,
          title: String(v.title ?? 'Untitled'),
          durationSeconds: Math.floor(Number(v.durationSeconds)),
          ...(typeof v.artistSlug === 'string' && /^[a-z0-9_-]{1,64}$/i.test(v.artistSlug) ? { artistSlug: v.artistSlug } : {}),
        })),
    }))
    .filter((c) => c.videos.length > 0)
    .sort((a, b) => a.number - b.number)
}

export type LineupSource = 'api' | 'seed'

/**
 * Loads the channel lineup from the Tampa Mixtape API, falling back to the
 * bundled seed so the TV always has something to show.
 */
export function useChannels(): { channels: Channel[]; source: LineupSource; loading: boolean } {
  const [channels, setChannels] = useState<Channel[]>(() => sanitize(seed))
  const [source, setSource] = useState<LineupSource>('seed')
  const [loading, setLoading] = useState<boolean>(Boolean(API_URL))

  useEffect(() => {
    if (!API_URL) return
    let controller: AbortController | null = null
    const load = () => {
      controller?.abort()
      controller = new AbortController()
      const timeout = window.setTimeout(() => controller?.abort(), 8000)
      fetch(`${API_URL}/api/tv/channels`, { signal: controller.signal })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
        .then((json) => {
          const parsed = sanitize(json)
          if (parsed.length > 0) {
            // Only swap state when something changed, so the player is not disturbed.
            setChannels((prev) => (JSON.stringify(prev) === JSON.stringify(parsed) ? prev : parsed))
            setSource('api')
          }
        })
        .catch(() => {
          /* keep what we have */
        })
        .finally(() => {
          window.clearTimeout(timeout)
          setLoading(false)
        })
    }
    load()
    // Admin edits (pulled videos, new additions) reach every set within a few minutes.
    const every = window.setInterval(load, 5 * 60 * 1000)
    const onVisible = () => {
      if (document.visibilityState === 'visible') load()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(every)
      document.removeEventListener('visibilitychange', onVisible)
      controller?.abort()
    }
  }, [])

  return { channels, source, loading }
}
