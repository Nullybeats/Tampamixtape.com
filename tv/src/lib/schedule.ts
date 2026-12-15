import type { Channel, NowPlaying, Video } from '../types'

export function totalDuration(channel: Channel): number {
  return channel.videos.reduce((sum, v) => sum + Math.max(1, Math.floor(v.durationSeconds)), 0)
}

/**
 * Deterministic broadcast clock. Given a channel and a timestamp (ms since
 * epoch) returns the video that is "airing" and how far into it we are.
 * Because every viewer computes this from the same wall clock, everyone sees
 * the same thing at the same moment, like a real broadcast.
 */
export function computeNowPlaying(channel: Channel, nowMs: number): NowPlaying | null {
  const videos = channel.videos
  if (videos.length === 0) return null

  const total = totalDuration(channel)
  const sinceEpoch = Math.max(0, Math.floor((nowMs - (channel.epochMs ?? 0)) / 1000))
  const elapsed = sinceEpoch % total

  let offset = 0
  for (let i = 0; i < videos.length; i++) {
    const duration = Math.max(1, Math.floor(videos[i].durationSeconds))
    if (elapsed < offset + duration) {
      const startSeconds = elapsed - offset
      const remainingSeconds = duration - startSeconds
      const nextIndex = (i + 1) % videos.length
      return {
        channel,
        current: videos[i],
        index: i,
        startSeconds,
        remainingSeconds,
        next: videos[nextIndex],
        nextAirsAt: new Date(nowMs + remainingSeconds * 1000),
      }
    }
    offset += duration
  }
  // Unreachable: elapsed < total by construction.
  return null
}

/** One airing of a video on the deterministic broadcast clock. */
export interface Airing {
  video: Video
  index: number
  /** Wall-clock ms at which the airing begins (may precede the window). */
  startMs: number
  /** Wall-clock ms at which the airing ends (may exceed the window). */
  endMs: number
}

/**
 * Every airing on `channel` that overlaps the half-open window [fromMs, toMs).
 * Walks forward from whatever is on at `fromMs`, wrapping through the playlist
 * as many times as needed, so a guide can draw any future minute client-side.
 */
export function scheduleWindow(channel: Channel, fromMs: number, toMs: number): Airing[] {
  if (toMs <= fromMs) return []
  const first = computeNowPlaying(channel, fromMs)
  if (!first) return []

  const videos = channel.videos
  const airings: Airing[] = []
  let index = first.index
  // computeNowPlaying works in whole seconds; anchor the first start on that grid.
  let startMs = Math.floor(fromMs / 1000) * 1000 - first.startSeconds * 1000

  while (startMs < toMs) {
    const video = videos[index]
    const endMs = startMs + Math.max(1, Math.floor(video.durationSeconds)) * 1000
    airings.push({ video, index, startMs, endMs })
    startMs = endMs
    index = (index + 1) % videos.length
  }
  return airings
}
