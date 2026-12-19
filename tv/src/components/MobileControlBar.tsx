import { useState } from 'react'
import { useTv } from '../context/TvContext'

function Icon({ d, fill = false }: { d: string; fill?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  )
}

const ICONS = {
  down: 'M6 9l6 6 6-6',
  up: 'M6 15l6-6 6 6',
  soundOn: 'M4 9v6h4l5 4V5L8 9H4zM16.5 8.5a5 5 0 0 1 0 7',
  soundOff: 'M4 9v6h4l5 4V5L8 9H4zM17 9l5 6M22 9l-5 6',
  pause: 'M8 5v14M16 5v14',
  play: 'M7 4l13 8-13 8z',
  full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  keypad: 'M5 5h2v2H5zM11 5h2v2h-2zM17 5h2v2h-2zM5 11h2v2H5zM11 11h2v2h-2zM17 11h2v2h-2zM5 17h2v2H5zM11 17h2v2h-2zM17 17h2v2h-2z',
}

/**
 * Phones: one row of chunky set buttons under the picture, in place of the
 * painted controls and the floating remote. The numbered keypad folds out.
 */
export function MobileControlBar() {
  const tv = useTv()
  const [keypad, setKeypad] = useState(false)
  const soundOn = tv.interacted && !tv.muted

  return (
    <div className="tv-bar relative z-[1] mx-auto mt-3 w-[min(96%,420px)]">
      <div className="tv-bar-row" role="toolbar" aria-label="TV controls">
        <button type="button" className="tv-bar-btn" onClick={() => tv.step(-1, 'bar')} aria-label="Channel down">
          <Icon d={ICONS.down} />
          <span>CH</span>
        </button>
        <button type="button" className="tv-bar-btn" onClick={() => tv.step(1, 'bar')} aria-label="Channel up">
          <Icon d={ICONS.up} />
          <span>CH</span>
        </button>
        <button
          type="button"
          className="tv-bar-btn"
          onClick={() => (soundOn ? tv.toggleMute() : tv.unmuteFromGesture())}
          aria-label={soundOn ? 'Mute' : 'Turn sound on'}
          aria-pressed={soundOn}
        >
          <Icon d={soundOn ? ICONS.soundOn : ICONS.soundOff} />
          <span>{soundOn ? 'SOUND' : 'MUTED'}</span>
        </button>
        <button type="button" className="tv-bar-btn" onClick={tv.togglePause} aria-label={tv.paused ? 'Resume live broadcast' : 'Pause'} aria-pressed={tv.paused}>
          <Icon d={tv.paused ? ICONS.play : ICONS.pause} fill={tv.paused} />
          <span>{tv.paused ? 'PLAY' : 'PAUSE'}</span>
        </button>
        {tv.canFullscreen && (
          <button type="button" className="tv-bar-btn" onClick={tv.toggleFullscreen} aria-label="Fullscreen">
            <Icon d={ICONS.full} />
            <span>FULL</span>
          </button>
        )}
        <button type="button" className="tv-bar-btn" onClick={() => setKeypad((k) => !k)} aria-expanded={keypad} aria-controls="tv-keypad" aria-label="Channel keypad">
          <Icon d={ICONS.keypad} />
          <span>KEYS</span>
        </button>
      </div>
      {keypad && (
        <div id="tv-keypad" className="mt-2 grid grid-cols-5 gap-1.5">
          {tv.channels.map((c) => (
            <button
              key={c.number}
              type="button"
              onClick={() => tv.tune(c.number, 'bar')}
              aria-pressed={c.number === tv.activeNumber}
              aria-label={`Channel ${c.number}: ${c.name}`}
              className="preset-key tv-bar-key font-led text-lg leading-none tabular-nums"
            >
              {c.number}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
