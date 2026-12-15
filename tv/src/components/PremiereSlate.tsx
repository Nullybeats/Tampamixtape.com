import { useTv } from '../context/TvContext'
import { useClock } from '../hooks/useLiveBroadcast'
import { formatRemaining } from '../lib/time'
import '../styles/tv.css'

const ANNOUNCE_MS = 30 * 60 * 1000

/**
 * On-screen premiere notices: a countdown strip in the last half hour before
 * it starts, and a PREMIERE tag while it airs (the dial is locked then).
 */
export function PremiereSlate() {
  const { premiere, locked, powered } = useTv()
  const now = useClock(1000)
  if (!premiere || !powered) return null

  const untilStart = premiere.startsAtMs - now
  const who = premiere.artistName ? `${premiere.artistName} — ` : ''

  if (locked) {
    return (
      <div className="slate slate--live" aria-live="polite">
        <span className="slate-dot" /> PREMIERE
      </div>
    )
  }
  if (untilStart > 0 && untilStart <= ANNOUNCE_MS) {
    return (
      <div className="slate slate--soon" aria-live="polite">
        <span className="slate-dot" /> PREMIERE IN {formatRemaining(untilStart / 1000)} · {who}"{premiere.title}" · CH 1
      </div>
    )
  }
  return null
}
