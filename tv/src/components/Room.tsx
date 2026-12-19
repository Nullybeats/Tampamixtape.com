import { type ReactNode } from 'react'
import { useTv } from '../context/TvContext'
import '../styles/wall.css'

/**
 * A Gulf Coast hotel room: old rose-stripe wallpaper with a rose frieze on a
 * walnut chair rail, painted beadboard below, and the palm outside throwing
 * its shadow through the blinds. The materials are real scans and photos
 * (public/assets/wall-*, credited in ATTRIBUTION.md); CSS only lights them.
 * The light follows the sun over Tampa (lib/daylight.ts): one multiply layer
 * carries the time of day, then window sun, lamp, colour grade and, after
 * dark, the screen's glow. With the lights off it is the TV and the neon.
 *
 * Layer stack inside the isolated room: 0 wall (fixed), 2 depth band below
 * the first screen, 4 vignette (fixed), 10 content, 20 grain (fixed, normal
 * blend: it sits above the YouTube iframe).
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
        <div className="hotel-light" />
        <div className="hotel-sun">
          <div className="hotel-palm" />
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
