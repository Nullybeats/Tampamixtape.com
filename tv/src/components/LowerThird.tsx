import type { NowPlaying } from '../types'
import { splitTitle } from './guideUtils'

/** Seconds at the start and end of each video when the card shows. */
const WINDOW_S = 8

interface Props {
  nowPlaying: NowPlaying | undefined
  /** Show regardless of position (right after a channel change). */
  forceShow: boolean
  channelNumber?: number
  channelName?: string
}

/** "Song (feat. X)" -> { song, feat } */
function splitFeat(song: string): { song: string; feat: string } {
  const m = song.match(/^(.*?)\s*[([]\s*(?:feat\.?|ft\.?|featuring)\s+([^)\]]+)[)\]]\s*$/i)
  return m ? { song: m[1].trim(), feat: m[2].trim() } : { song, feat: '' }
}

/**
 * Music-television artist card in the bottom-left of the picture: artist,
 * song, featured artists and the channel. It shows for the first and last few
 * seconds of each video, and right after tuning in.
 */
export function LowerThird({ nowPlaying, forceShow, channelNumber, channelName }: Props) {
  if (!nowPlaying) return null
  const elapsed = Math.max(0, nowPlaying.current.durationSeconds - nowPlaying.remainingSeconds)
  const visible = forceShow || elapsed < WINDOW_S || nowPlaying.remainingSeconds <= WINDOW_S
  const { artist, song: rawSong } = splitTitle(nowPlaying.current.title)
  const { song, feat } = splitFeat(rawSong)

  return (
    <div aria-hidden className="lower-third pointer-events-none absolute bottom-[9%] left-[6%] z-40 max-w-[78%]" data-visible={visible}>
      <p className="lower-third-artist font-display">{artist}</p>
      {song && <p className="lower-third-song">&ldquo;{song}&rdquo;</p>}
      {feat && <p className="lower-third-feat">feat. {feat}</p>}
      <p className="lower-third-chan font-led">
        TAMPA MIXTAPE TV &middot; CH {channelNumber ?? '--'}
        {channelName ? ` ${channelName.toUpperCase()}` : ''}
      </p>
    </div>
  )
}
