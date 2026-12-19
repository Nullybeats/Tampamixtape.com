import { useMemo, type ReactNode } from 'react'
import { useTv } from '../context/TvContext'
import '../styles/wall.css'

/** One palm frond as SVG paths: a drooping rib with leaflets fanning off both sides. */
function frond(x: number, y: number, angleDeg: number, length: number, droop: number): string {
  const a = (angleDeg * Math.PI) / 180
  const point = (t: number) => {
    // The rib bends downward toward the tip.
    const bend = droop * t * t
    return [x + Math.cos(a) * length * t, y + Math.sin(a) * length * t + bend * length * 0.35] as const
  }
  const [tx, ty] = point(1)
  const [mx, my] = point(0.5)
  let d = `M${x},${y} Q${mx},${my} ${tx},${ty} `
  for (let t = 0.08; t < 0.98; t += 0.035) {
    const [px, py] = point(t)
    const leaf = length * 0.36 * (1 - t * 0.7)
    for (const side of [-1, 1]) {
      const la = a + side * (1.05 - t * 0.35)
      const ex = px + Math.cos(la) * leaf
      const ey = py + Math.sin(la) * leaf + leaf * 0.45
      const cx = px + Math.cos(la) * leaf * 0.5
      const cy = py + Math.sin(la) * leaf * 0.5
      d += `M${px.toFixed(1)},${py.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)} `
    }
  }
  return d
}

function PalmShadow() {
  const d = useMemo(
    () =>
      [
        frond(90, 40, 10, 360, 0.9),
        frond(80, 50, 40, 330, 0.8),
        frond(70, 30, -20, 300, 1.1),
        frond(100, 60, 70, 260, 0.6),
        frond(60, 45, -55, 240, 1.0),
      ].join(' '),
    [],
  )
  return (
    <svg className="hotel-palm" viewBox="0 0 520 480" preserveAspectRatio="xMidYMid meet" aria-hidden>
      <path d={d} fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
    </svg>
  )
}

/**
 * A Gulf Coast hotel room, late 90s: striped vinyl wallpaper over plaster,
 * a wave-scroll border on a painted chair rail, beadboard below, in seafoam and sand,
 * afternoon light coming through the blinds with palm shadows moving in it,
 * a bedside lamp for the evening. The light follows the sun over Tampa
 * (see lib/daylight.ts); with the lights off it is the TV, the neon and the
 * night outside. One photo: a grey plaster detail tile (tex-hotel-plaster.jpg); the rest is CSS.
 *
 * Layer stack inside the isolated room: 0 wall (fixed: paper, wainscot, rail, plaster, window
 * light, palm shadow, lamp, colour grade), 2 depth band below the first
 * screen, 4 vignette (fixed), 10 content, 20 grain (fixed, normal blend: it
 * sits above the YouTube iframe).
 */
export function Room({ children }: { children: ReactNode }) {
  const { lights, scene } = useTv()

  return (
    <div className="room relative isolate min-h-screen overflow-x-clip" data-lights={lights} data-scene={scene}>
      <div aria-hidden className="hotel-wall">
        <div className="hotel-paper" />
        <div className="hotel-wainscot" />
        <div className="hotel-rail" />
        <div className="hotel-plaster" />
        <div className="hotel-contact" />
        <div className="hotel-sun">
          <PalmShadow />
        </div>
        <div className="hotel-lamp" />
        <div className="hotel-grade" />
        <div className="hotel-glow" />
      </div>
      <div aria-hidden className="room-depth pointer-events-none absolute inset-x-0 bottom-0 top-[100vh]" />
      <div aria-hidden className="room-vignette" />
      <div className="relative z-10">{children}</div>
      <div aria-hidden className="room-grain" />
    </div>
  )
}
