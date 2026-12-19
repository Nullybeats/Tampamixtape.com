import { formatAirTime, formatRemaining } from '../lib/time'
import type { Channel, NowPlaying } from '../types'
import { splitTitle } from './guideUtils'

interface Props {
  channels: Channel[]
  nowByChannel: Map<number, NowPlaying>
  activeNumber: number | undefined
  onTune: (number: number) => void
}

const FILLS = ['cyan', 'maroon', 'brown'] as const

/**
 * Phones: the listings as one card per channel instead of a time grid.
 * Same colours and type as the grid; every row says what is on, what is
 * next and when, with a big tune-in target.
 */
export function GuideList({ channels, nowByChannel, activeNumber, onTune }: Props) {
  return (
    <ol className="guide-list">
      {channels.map((c, i) => {
        const np = nowByChannel.get(c.number)
        const active = c.number === activeNumber
        const cur = np ? splitTitle(np.current.title) : null
        const next = np ? splitTitle(np.next.title) : null
        return (
          <li key={c.number} className={`guide-list-row guide-fill-${FILLS[i % FILLS.length]}${active ? ' is-active' : ''}`}>
            <div className="guide-list-chan">
              <span className="guide-chan-num">{c.number}</span>
              {active && <span className="guide-on-tag">ON</span>}
            </div>
            <div className="guide-list-body">
              <p className="guide-list-name">{c.name}</p>
              {cur && np ? (
                <>
                  <p className="guide-list-now">
                    <span className="guide-list-label">NOW</span> {cur.artist}
                    {cur.song ? ` "${cur.song}"` : ''} <span className="guide-list-left">{formatRemaining(np.remainingSeconds)} left</span>
                  </p>
                  {next && (
                    <p className="guide-list-next">
                      <span className="guide-list-label">{formatAirTime(np.nextAirsAt)}</span> {next.artist}
                      {next.song ? ` "${next.song}"` : ''}
                    </p>
                  )}
                </>
              ) : (
                <p className="guide-list-now">Off the air</p>
              )}
            </div>
            <button
              type="button"
              className="guide-list-tune"
              onClick={() => onTune(c.number)}
              aria-pressed={active}
              aria-label={active ? `Channel ${c.number} is on` : `Tune in to channel ${c.number}, ${c.name}`}
            >
              {active ? 'WATCHING' : 'TUNE IN'}
            </button>
          </li>
        )
      })}
    </ol>
  )
}
