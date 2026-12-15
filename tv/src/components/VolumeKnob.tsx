import { useRef } from 'react'
import '../styles/tv.css'

interface Props {
  volume: number
  muted: boolean
  onVolume: (v: number) => void
  onToggleMute: () => void
  size?: number
}

/**
 * Volume knob: click-drag or wheel to adjust, click the label to mute.
 * Rotates through 270 degrees from 0 to 100. Same knurled construction as
 * the channel dial, one size down.
 */
export function VolumeKnob({ volume, muted, onVolume, onToggleMute, size = 64 }: Props) {
  const dragging = useRef<{ startY: number; startVolume: number } | null>(null)
  const rotation = -135 + (volume / 100) * 270

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    dragging.current = { startY: e.clientY, startVolume: volume }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragging.current) return
    const delta = dragging.current.startY - e.clientY
    onVolume(dragging.current.startVolume + delta * 0.6)
  }
  const onPointerUp = () => {
    dragging.current = null
  }
  const onWheel = (e: React.WheelEvent<HTMLButtonElement>) => {
    onVolume(volume + (e.deltaY < 0 ? 5 : -5))
  }
  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
      e.preventDefault()
      onVolume(volume + 5)
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
      e.preventDefault()
      onVolume(volume - 5)
    }
  }

  const skirt = size + 8
  const box = size + 28
  const tickRadius = skirt / 2 + 6

  return (
    <div className="flex flex-col items-center gap-1.5 select-none">
      <div className="relative" style={{ width: box, height: box }}>
        {/* Index marks over the 270deg sweep, MIN and MAX at the ends */}
        {Array.from({ length: 10 }, (_, i) => (
          <span
            key={i}
            aria-hidden
            className={`knob-tick ${i === 0 || i === 9 ? 'knob-tick-major' : ''}`}
            style={{ transform: `rotate(${-135 + i * 30}deg) translateY(-${tickRadius + 3}px)` }}
          />
        ))}
        <span
          aria-hidden
          className="knob-skirt absolute left-1/2 top-1/2"
          style={{ width: skirt, height: skirt, transform: 'translate(-50%, -50%)' }}
        >
          <span className="knob-knurl absolute inset-0" />
        </span>
        <button
          type="button"
          role="slider"
          aria-label="Volume"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={volume}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onWheel={onWheel}
          onKeyDown={onKeyDown}
          className="knob-cap absolute left-1/2 top-1/2 cursor-ns-resize touch-none outline-none focus-visible:ring-2 focus-visible:ring-coral/70"
          style={{ width: size, height: size, transform: `translate(-50%, -50%) rotate(${rotation}deg)` }}
        >
          <span aria-hidden className="knob-pointer" />
        </button>
      </div>
      <button
        type="button"
        onClick={onToggleMute}
        aria-pressed={muted}
        aria-label={muted ? 'Unmute' : 'Mute'}
        className={`badge-label transition-colors ${muted ? '!text-[#ff6a60] [text-shadow:0_0_6px_rgba(255,80,70,0.6)]' : 'hover:!text-[#c9c9cd]'}`}
      >
        {muted ? 'Muted' : 'Volume'}
      </button>
    </div>
  )
}
