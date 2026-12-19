import { describe, expect, it } from 'vitest'
import { computeNowPlaying, scheduleWindow, totalDuration } from './schedule'
import type { Channel } from '../types'

const channel: Channel = {
  number: 2,
  name: 'Test',
  description: '',
  videos: [
    { youtubeId: 'a', title: 'A', durationSeconds: 100 },
    { youtubeId: 'b', title: 'B', durationSeconds: 50 },
    { youtubeId: 'c', title: 'C', durationSeconds: 25 },
  ],
}

describe('computeNowPlaying', () => {
  it('sums durations', () => {
    expect(totalDuration(channel)).toBe(175)
  })

  it('joins the first video in progress', () => {
    const np = computeNowPlaying(channel, 30_000)!
    expect(np.current.youtubeId).toBe('a')
    expect(np.startSeconds).toBe(30)
    expect(np.remainingSeconds).toBe(70)
    expect(np.next.youtubeId).toBe('b')
    expect(np.nextAirsAt.getTime()).toBe(100_000)
  })

  it('switches exactly at a boundary', () => {
    expect(computeNowPlaying(channel, 99_999)!.current.youtubeId).toBe('a')
    const np = computeNowPlaying(channel, 100_000)!
    expect(np.current.youtubeId).toBe('b')
    expect(np.startSeconds).toBe(0)
  })

  it('wraps around the loop and points "next" back to the first video', () => {
    const np = computeNowPlaying(channel, (175 + 160) * 1000)!
    expect(np.current.youtubeId).toBe('c')
    expect(np.startSeconds).toBe(10)
    expect(np.next.youtubeId).toBe('a')
  })

  it('returns null for an empty channel', () => {
    expect(computeNowPlaying({ ...channel, videos: [] }, Date.now())).toBeNull()
  })
})

describe('scheduleWindow', () => {
  it('includes the airing already in progress at the window start', () => {
    // a: 0-100s, b: 100-150s, c: 150-175s, then wraps.
    const airings = scheduleWindow(channel, 30_000, 60_000)
    expect(airings).toHaveLength(1)
    expect(airings[0].video.youtubeId).toBe('a')
    expect(airings[0].startMs).toBe(0)
    expect(airings[0].endMs).toBe(100_000)
    expect(airings[0].index).toBe(0)
  })

  it('lists several consecutive airings that overlap the window', () => {
    const airings = scheduleWindow(channel, 90_000, 160_000)
    expect(airings.map((a) => a.video.youtubeId)).toEqual(['a', 'b', 'c'])
    expect(airings.map((a) => a.startMs)).toEqual([0, 100_000, 150_000])
    expect(airings.map((a) => a.endMs)).toEqual([100_000, 150_000, 175_000])
  })

  it('wraps past the end of the playlist back to the first video', () => {
    const airings = scheduleWindow(channel, 160_000, 300_000)
    expect(airings.map((a) => a.video.youtubeId)).toEqual(['c', 'a', 'b'])
    expect(airings[1].startMs).toBe(175_000)
    expect(airings[1].index).toBe(0)
    expect(airings[2].startMs).toBe(275_000)
    expect(airings[2].endMs).toBe(325_000)
  })

  it('treats the window as half-open at its end', () => {
    const airings = scheduleWindow(channel, 0, 100_000)
    expect(airings.map((a) => a.video.youtubeId)).toEqual(['a'])
  })

  it('returns nothing for an empty channel or an empty window', () => {
    expect(scheduleWindow({ ...channel, videos: [] }, 0, 60_000)).toEqual([])
    expect(scheduleWindow(channel, 60_000, 60_000)).toEqual([])
  })
})

describe('epochMs', () => {
  const ch = { number: 1, name: 'Premiere', description: '', epochMs: 1_000_000, videos: [{ youtubeId: 'a', title: 'A', durationSeconds: 100 }] }
  it('counts from the channel epoch, not the Unix epoch', () => {
    expect(computeNowPlaying(ch, 1_000_000 + 30_000)?.startSeconds).toBe(30)
  })
  it('clamps to the start before the epoch', () => {
    expect(computeNowPlaying(ch, 500_000)?.startSeconds).toBe(0)
  })
})

describe('earlier on this channel', () => {
  it('lists the airings that finished before now, newest first', () => {
    const ch = { number: 9, name: 'T', description: '', videos: [
      { youtubeId: 'a', title: 'A — 1', durationSeconds: 60 },
      { youtubeId: 'b', title: 'B — 2', durationSeconds: 120 },
    ] }
    const now = 10 * 60_000 // 600s into a 180s loop: 3 full loops (540s) + 60s, so "b" is airing
    const done = scheduleWindow(ch, now - 600_000, now).filter((a) => a.endMs <= now).reverse()
    expect(done[0].video.youtubeId).toBe('a')
    expect(done[0].endMs).toBe(now)
    expect(done[1].video.youtubeId).toBe('b')
    expect(done.every((a) => a.endMs <= now)).toBe(true)
  })
})
