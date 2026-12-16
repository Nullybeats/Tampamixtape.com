import { useRef } from 'react'
import { useTv } from '../context/TvContext'
import '../styles/tv.css'
import { asset } from '../lib/asset'

/**
 * Live controls laid over the monitor plate's own painted buttons and knob.
 * Every position is a percentage of the plate image (measured from the render).
 */
const COLS = [38.05, 41.15, 44.22, 47.29, 50.41]
const ROWS = [89.74, 94.28]
const BTN = { w: 1.68, h: 2.02 }
const ARROW = { x: 54.92, up: 89.74, down: 94.28 }
const POWER = { x: 86.3, y: 91.82, w: 2.16, h: 2.55 }
const LED = { x: 86.18, y: 89.61, s: 0.62 }
const KNOB = { left: 78.023, top: 90.383, w: 3.263, h: 3.613 }

function at(x: number, y: number, w: number, h: number): React.CSSProperties {
  // Hit areas are padded beyond the painted face so they are comfortable to click.
  const px = 0.5
  const py = 0.55
  return { left: `${x - w / 2 - px}%`, top: `${y - h / 2 - py}%`, width: `${w + px * 2}%`, height: `${h + py * 2}%` }
}

/** The VOLUME knob: a cut-out of the rendered cap that turns 270 degrees with the level. */
function VolumeSprite() {
  const { volume, muted, setVolume, toggleMute } = useTv()
  const drag = useRef<{ y: number; v: number; moved: boolean } | null>(null)
  const rotation = -135 + (volume / 100) * 270

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    drag.current = { y: e.clientY, v: volume, moved: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current
    if (!d) return
    const delta = d.y - e.clientY
    if (Math.abs(delta) > 2) d.moved = true
    if (d.moved) setVolume(d.v + delta * 0.8)
  }
  const onPointerUp = () => {
    const d = drag.current
    drag.current = null
    if (d && !d.moved) toggleMute()
  }

  return (
    <button
      type="button"
      role="slider"
      aria-label={muted ? 'Volume (muted). Drag to adjust, click to unmute' : 'Volume. Drag to adjust, click to mute'}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(volume)}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onWheel={(e) => setVolume(volume + (e.deltaY < 0 ? 5 : -5))}
      onKeyDown={(e) => {
        if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
          e.preventDefault()
          setVolume(volume + 5)
        } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
          e.preventDefault()
          setVolume(volume - 5)
        }
      }}
      className="set-knob absolute outline-none focus-visible:ring-2 focus-visible:ring-coral/70"
      data-muted={muted}
      style={{ left: `${KNOB.left}%`, top: `${KNOB.top}%`, width: `${KNOB.w}%`, height: `${KNOB.h}%` }}
    >
      <img src={asset("/assets/tv-pvm-knob.png")} alt="" draggable={false} style={{ transform: `rotate(${rotation}deg)` }} />
    </button>
  )
}

export function SetControls() {
  const tv = useTv()
  const { channels, activeNumber } = tv

  return (
    <>
      {/* Two rows of five push buttons: channel presets */}
      {channels.slice(0, 10).map((c, i) => {
        const col = i % 5
        const row = Math.floor(i / 5)
        const active = c.number === activeNumber
        return (
          <button
            key={c.number}
            type="button"
            onClick={() => tv.tune(c.number)}
            aria-pressed={active}
            aria-label={`Channel ${c.number}: ${c.name}`}
            title={`${c.number} ${c.name}`}
            className="set-btn absolute outline-none focus-visible:ring-2 focus-visible:ring-coral/70"
            style={at(COLS[col], ROWS[row], BTN.w, BTN.h)}
          />
        )
      })}

      {/* Arrow pad: channel up / down */}
      <button
        type="button"
        onClick={() => tv.step(1)}
        aria-label="Channel up"
        className="set-btn absolute outline-none focus-visible:ring-2 focus-visible:ring-coral/70"
        style={at(ARROW.x, ARROW.up, BTN.w, BTN.h)}
      />
      <button
        type="button"
        onClick={() => tv.step(-1)}
        aria-label="Channel down"
        className="set-btn absolute outline-none focus-visible:ring-2 focus-visible:ring-coral/70"
        style={at(ARROW.x, ARROW.down, BTN.w, BTN.h)}
      />

      <VolumeSprite />

      {/* Power key and its LED */}
      <button
        type="button"
        onClick={tv.togglePower}
        aria-pressed={tv.powered}
        aria-label={tv.powered ? 'Turn the set off' : 'Turn the set on'}
        className="set-btn set-btn--power absolute outline-none focus-visible:ring-2 focus-visible:ring-coral/70"
        style={at(POWER.x, POWER.y, POWER.w, POWER.h)}
      />
      <span
        aria-hidden
        className="set-led absolute"
        data-on={tv.powered}
        style={{ left: `${LED.x - LED.s / 2}%`, top: `${LED.y - LED.s / 2}%`, width: `${LED.s}%`, aspectRatio: 1 }}
      />
    </>
  )
}
