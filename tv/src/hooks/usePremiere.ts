import { useEffect, useState } from 'react'
import type { Premiere } from '../types'

const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '')
const POLL_MS = 30_000

function parse(json: unknown): Premiere | null {
  const p = (json as { premiere?: Record<string, unknown> } | null)?.premiere
  if (!p || typeof p.youtubeId !== 'string') return null
  const startsAtMs = Date.parse(String(p.startsAt))
  const durationSeconds = Math.floor(Number(p.durationSeconds))
  if (!Number.isFinite(startsAtMs) || !(durationSeconds > 0)) return null
  return {
    youtubeId: p.youtubeId,
    title: String(p.title ?? 'Premiere'),
    artistName: p.artistName ? String(p.artistName) : null,
    durationSeconds,
    startsAtMs,
    endsAtMs: startsAtMs + durationSeconds * 1000,
  }
}

/** Polls the API for a scheduled premiere. Null when there is none. */
export function usePremiere(): Premiere | null {
  const [premiere, setPremiere] = useState<Premiere | null>(null)
  useEffect(() => {
    if (!API_URL) return
    let cancelled = false
    const load = () =>
      fetch(`${API_URL}/api/tv/premiere`, { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          if (cancelled) return
          const next = parse(json)
          setPremiere((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next))
        })
        .catch(() => {
          /* keep the last known state */
        })
    load()
    const id = window.setInterval(load, POLL_MS)
    const onVisible = () => {
      if (document.visibilityState === 'visible') load()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])
  return premiere
}
