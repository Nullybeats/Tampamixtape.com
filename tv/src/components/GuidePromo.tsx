import { useState } from 'react'
import { TAMPA_TZ, formatAirTime, formatRemaining } from '../lib/time'
import type { Channel, NowPlaying, Premiere } from '../types'
import { splitTitle } from './guideUtils'

interface Props {
  channel: Channel | undefined
  nowPlaying: NowPlaying | undefined
  now: number
  premiere?: Premiere | null
}

/** Top half of the listings screen: what the set is tuned to right now. */
export function GuidePromo({ channel, nowPlaying, now, premiere = null }: Props) {
  const upcoming = premiere && now < premiere.startsAtMs ? premiere : null
  const id = nowPlaying?.current.youtubeId
  // Remounting the art block (keyed by video id) resets this without an effect.
  const [brokenId, setBrokenId] = useState<string | null>(null)

  const weekday = new Date(now).toLocaleDateString('en-US', { weekday: 'long', timeZone: TAMPA_TZ })
  const title = nowPlaying?.current.title ?? 'Off the air'
  const { artist, song } = splitTitle(title)
  const showThumb = id && brokenId !== id

  return (
    <div className="guide-promo" aria-live="off">
      <div className="guide-promo-text">
        <p className="guide-promo-line guide-promo-channel">{channel?.name ?? 'Tampa Mixtape'}</p>
        <p className="guide-promo-line guide-promo-title">
          <span className="guide-quoted">"{title}"</span>
          {nowPlaying && (
            <span className="guide-tag" aria-label={`${formatRemaining(nowPlaying.remainingSeconds)} left`}>
              {formatRemaining(nowPlaying.remainingSeconds)} LEFT
            </span>
          )}
        </p>
        <p className="guide-promo-line guide-promo-day">{weekday}</p>
        <p className="guide-promo-line">{channel ? `Channel ${channel.number}` : 'No signal'}</p>
        {upcoming && (
          <p className="guide-promo-line guide-promo-premiere">
            <span className="guide-tag guide-tag--hot">PREMIERE</span> {formatAirTime(new Date(upcoming.startsAtMs))}
            {new Date(upcoming.startsAtMs).toDateString() !== new Date(now).toDateString()
              ? ` ${new Date(upcoming.startsAtMs).toLocaleDateString('en-US', { weekday: 'short', timeZone: TAMPA_TZ })}`
              : ''}{' '}
            · {upcoming.artistName ? `${upcoming.artistName} — ` : ''}"{upcoming.title}" · CH 1
          </p>
        )}
      </div>
      <div className="guide-promo-art" key={id ?? 'none'}>
        {showThumb ? (
          <img
            key={id}
            className="guide-promo-img"
            src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
            alt=""
            onError={() => setBrokenId(id)}
          />
        ) : (
          <div className="guide-promo-img guide-promo-blank" aria-hidden />
        )}
        <div className="guide-promo-overlay">
          <p className="guide-promo-artist">{artist}</p>
          {song && <p className="guide-promo-song">{song}</p>}
        </div>
      </div>
    </div>
  )
}
