import { useMemo, useState } from 'react'
import { useTv } from '../context/TvContext'
import { track } from '../lib/analytics'
import { scheduleWindow } from '../lib/schedule'
import { formatAirTime, formatRemaining } from '../lib/time'
import type { NowPlaying, Video } from '../types'
import { splitTitle } from './guideUtils'

const SITE = 'https://www.tampamixtape.com'
const RECENT = 8

export function channelLink(number: number): string {
  return `${SITE}/tv/?ch=${number}`
}

function profileUrl(v: Video): string | null {
  return v.artistSlug ? `${SITE}/${v.artistSlug}` : null
}

function youtubeUrl(v: Video): string {
  return `https://www.youtube.com/watch?v=${v.youtubeId}`
}

interface Props {
  nowPlaying: NowPlaying | undefined
  now: number
  onOpenGuide: () => void
}

/**
 * The station info panel under the set: what is on, what is next, where to
 * find the artist, and what played earlier on this channel.
 */
export function NowPlayingCard({ nowPlaying, now, onOpenGuide }: Props) {
  const tv = useTv()
  const [copied, setCopied] = useState(false)
  const channel = tv.channel
  const video = nowPlaying?.current
  const { artist, song } = splitTitle(video?.title ?? '')
  const next = nowPlaying ? splitTitle(nowPlaying.next.title) : null

  // Earlier on this channel: the schedule is deterministic, so history is just the clock run backwards.
  const minute = Math.floor(now / 60_000)
  const recent = useMemo(() => {
    if (!channel) return []
    const t = minute * 60_000
    return scheduleWindow(channel, t - 2 * 3600_000, t)
      .filter((a) => a.endMs <= t)
      .slice(-RECENT)
      .reverse()
  }, [channel, minute])

  const share = async () => {
    if (!channel) return
    const url = channelLink(channel.number)
    const text = video ? `Watching ${artist}${song ? ` "${song}"` : ''} on Tampa Mixtape TV, channel ${channel.number}` : 'Tampa Mixtape TV'
    track('tv_share', { channel: channel.number, youtubeId: video?.youtubeId })
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Tampa Mixtape TV', text, url })
        return
      }
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      /* dismissed */
    }
  }

  const progress = nowPlaying ? 1 - nowPlaying.remainingSeconds / Math.max(1, nowPlaying.current.durationSeconds) : 0
  const profile = video ? profileUrl(video) : null

  return (
    <section className="np-card" aria-label="Now playing">
      <div className="np-main">
        <p className="np-chan font-led">
          <span className="np-onair" aria-hidden /> ON AIR &middot; CH {channel?.number ?? '--'} {channel?.name.toUpperCase()}
        </p>
        {video ? (
          <>
            <p className="np-title">
              <span className="np-artist font-display">{artist}</span>
              {song && <span className="np-song">&ldquo;{song}&rdquo;</span>}
            </p>
            <div className="np-progress" role="progressbar" aria-label="Song progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
              <span style={{ width: `${progress * 100}%` }} />
            </div>
            <p className="np-meta">
              {formatRemaining(nowPlaying!.remainingSeconds)} left
              {next && (
                <>
                  {' '}
                  &middot; Next at {formatAirTime(nowPlaying!.nextAirsAt)}: {next.artist}
                  {next.song ? ` "${next.song}"` : ''}
                </>
              )}
            </p>
          </>
        ) : (
          <p className="np-song">Off the air</p>
        )}
      </div>

      <div className="np-actions">
        {profile && (
          <a className="np-btn np-btn--hot" href={profile} target="_blank" rel="noreferrer" onClick={() => track('tv_artist_profile_clicked', { slug: video?.artistSlug, placement: 'now_playing' })}>
            Artist profile
          </a>
        )}
        {video && (
          <a className="np-btn" href={youtubeUrl(video)} target="_blank" rel="noreferrer" onClick={() => track('tv_youtube_clicked', { youtubeId: video.youtubeId, placement: 'now_playing' })}>
            Watch on YouTube
          </a>
        )}
        <button type="button" className="np-btn" onClick={share}>
          {copied ? 'Link copied' : 'Share channel'}
        </button>
        <button type="button" className="np-btn np-btn--guide" onClick={onOpenGuide}>
          TV Guide &#9660;
        </button>
      </div>

      <div className="np-foot">
        <div className="np-toggles">
          <button type="button" className="np-toggle" aria-pressed={tv.theater} onClick={tv.toggleTheater} title="Theater mode (T)">
            Theater
          </button>
          <button type="button" className="np-toggle" aria-pressed={tv.cleanPicture} onClick={tv.toggleCleanPicture} title="Turn the scanlines off">
            Clean picture
          </button>
          {tv.canFullscreen && (
            <button type="button" className="np-toggle" onClick={tv.toggleFullscreen} title="Fullscreen (F)">
              Fullscreen
            </button>
          )}
        </div>
      </div>

      {recent.length > 0 && (
        <details className="np-recent">
          <summary>Earlier on channel {channel?.number}</summary>
          <ol>
            {recent.map((a) => {
              const t = splitTitle(a.video.title)
              const p = profileUrl(a.video)
              return (
                <li key={a.startMs}>
                  <span className="np-recent-time">{formatAirTime(new Date(a.startMs))}</span>
                  <span className="np-recent-title">
                    {p ? (
                      <a href={p} target="_blank" rel="noreferrer" onClick={() => track('tv_artist_profile_clicked', { slug: a.video.artistSlug, placement: 'recent' })}>
                        {t.artist}
                      </a>
                    ) : (
                      t.artist
                    )}
                    {t.song ? ` "${t.song}"` : ''}
                  </span>
                  <a className="np-recent-yt" href={youtubeUrl(a.video)} target="_blank" rel="noreferrer" aria-label={`Watch ${a.video.title} on YouTube`} onClick={() => track('tv_youtube_clicked', { youtubeId: a.video.youtubeId, placement: 'recent' })}>
                    YouTube
                  </a>
                </li>
              )
            })}
          </ol>
        </details>
      )}
    </section>
  )
}
