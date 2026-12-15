import { useRef, useState } from 'react'
import type { Channel } from '../types'
import '../styles/tv.css'

/** Signed shortest angular distance from `from` to `to`, in degrees. */
function shortestDiff(from: number, to: number): number {
  return ((((to - from) % 360) + 540) % 360) - 180
}

interface Props {
  channels: Channel[]
  activeNumber: number | undefined
  onSelect: (number: number) => void
  size?: number
}

/**
 * Rotary channel selector: a knurled skirt, a machined cap with a white
 * pointer line, and a ring of index ticks with the channel numbers printed
 * around it like a VHF dial. Drag the knob to turn it freely: it clicks
 * through each detent as the pointer passes it and snaps to the nearest
 * channel on release. A plain click advances one channel, the wheel steps
 * either way, and clicking a number jumps straight to it.
 */
export function ChannelDial({ channels, activeNumber, onSelect, size = 88 }: Props) {
  const count = Math.max(1, channels.length)
  const activeIndex = Math.max(0, channels.findIndex((c) => c.number === activeNumber))
  const step = 360 / count
  const target = activeIndex * step

  // Continuous rotation so the cap always takes the shortest path to the
  // selected channel instead of unwinding a full turn when it wraps.
  const [rest, setRest] = useState(target)
  const [prevTarget, setPrevTarget] = useState(target)
  if (prevTarget !== target) {
    setPrevTarget(target)
    setRest(rest + shortestDiff(rest, target))
  }

  const [dragAngle, setDragAngle] = useState<number | null>(null)
  const drag = useRef<{ startPointer: number; startRotation: number; lastPointer: number; detent: number; moved: boolean } | null>(null)
  const rotation = dragAngle ?? rest

  const selectIndex = (i: number) => {
    if (channels.length === 0) return
    onSelect(channels[((i % count) + count) % count].number)
  }
  const advance = () => selectIndex(activeIndex + 1)

  const pointerAngle = (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI
  }
  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return
    const a = pointerAngle(e)
    drag.current = { startPointer: a, lastPointer: a, startRotation: rest, detent: Math.round(rest / step), moved: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current
    if (!d) return
    const a = pointerAngle(e)
    d.startRotation += shortestDiff(d.lastPointer, a)
    d.lastPointer = a
    const angle = d.startRotation
    if (Math.abs(shortestDiff(rest, angle)) > 3) d.moved = true
    if (!d.moved) return
    setDragAngle(angle)
    const detent = Math.round(angle / step)
    if (detent !== d.detent) {
      d.detent = detent
      selectIndex(detent)
    }
  }
  const onPointerUp = () => {
    const d = drag.current
    drag.current = null
    if (!d) return
    if (!d.moved) {
      advance()
    } else {
      // Settle on the nearest detent, keeping the turns the user wound on.
      setRest(d.detent * step)
      setPrevTarget(((d.detent % count) + count) % count * step)
    }
    setDragAngle(null)
  }
  const onWheel = (e: React.WheelEvent<HTMLButtonElement>) => {
    if (Math.abs(e.deltaY) < 2) return
    selectIndex(activeIndex + (e.deltaY > 0 ? 1 : -1))
  }

  const skirt = size + 8
  const box = size + 56
  const tickRadius = skirt / 2 + 5
  const numeralRadius = skirt / 2 + 17
  const minorTicks = 36 // every 10deg

  return (
    <div className="relative flex flex-col items-center gap-1.5 select-none">
      <div className="relative" style={{ width: box, height: box }}>
        {/* Index ring: minor ticks every 10deg, major ticks at channel positions */}
        {Array.from({ length: minorTicks }, (_, i) => (
          <span
            key={`t${i}`}
            aria-hidden
            className="knob-tick"
            style={{ transform: `rotate(${i * (360 / minorTicks)}deg) translateY(-${tickRadius + 3}px)` }}
          />
        ))}
        {channels.map((c, i) => (
          <span
            key={`m${c.number}`}
            aria-hidden
            className="knob-tick knob-tick-major"
            style={{ transform: `rotate(${i * step}deg) translateY(-${tickRadius + 5}px)` }}
          />
        ))}

        {/* Printed channel numerals */}
        {channels.map((c, i) => {
          const angle = (i * step - 90) * (Math.PI / 180)
          const x = Math.cos(angle) * numeralRadius + box / 2
          const y = Math.sin(angle) * numeralRadius + box / 2
          const active = c.number === activeNumber
          return (
            <button
              key={c.number}
              type="button"
              onClick={() => onSelect(c.number)}
              aria-label={`Channel ${c.number}: ${c.name}`}
              aria-pressed={active}
              className="knob-numeral rounded-full px-1 py-0.5 tabular-nums outline-none focus-visible:ring-1 focus-visible:ring-coral/70"
              style={{ left: x, top: y, transform: 'translate(-50%, -50%)' }}
            >
              {c.number}
            </button>
          )
        })}

        {/* Knurled skirt (static) */}
        <span
          aria-hidden
          className="knob-skirt absolute left-1/2 top-1/2"
          style={{ width: skirt, height: skirt, transform: 'translate(-50%, -50%)' }}
        >
          <span className="knob-knurl absolute inset-0" />
        </span>

        {/* Cap: rotates with the selection */}
        <button
          type="button"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onWheel={onWheel}
          aria-label="Turn channel dial"
          className={`knob-cap absolute left-1/2 top-1/2 outline-none focus-visible:ring-2 focus-visible:ring-coral/70 ${dragAngle !== null ? 'knob-cap-turning' : ''}`}
          style={{ width: size, height: size, transform: `translate(-50%, -50%) rotate(${rotation}deg)` }}
        >
          <span aria-hidden className="knob-pointer" />
        </button>
      </div>
      <span className="badge-label">Channel</span>
    </div>
  )
}
