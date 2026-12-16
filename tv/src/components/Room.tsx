import { useEffect, type ReactNode } from 'react'
import { motion, useMotionValue, useSpring, useMotionTemplate } from 'framer-motion'
import { useTv } from '../context/TvContext'
import '../styles/wall.css'
import { asset } from '../lib/asset'

const BACKDROP_LIT = asset('/assets/bg-studio-warm-bokeh.jpg')
const BACKDROP_DARK = asset('/assets/bg-studio-stage-gels.jpg')

/**
 * A late-night music TV control room, 1989. Behind the desk, out of focus,
 * the studio floor: coral and cyan gels, racks with LED glow. A warm desk
 * practical follows the pointer; with the lights off the studio goes blue
 * and only the neon and the screen light the set.
 *
 * Layer stack (z inside the isolated room): 0 backdrop photo (fixed),
 * 1 gel pools (screen blend, behind content), 2 depth band below the first
 * viewport, 3 pointer practical, 4 vignette (fixed), 10 content,
 * 20 grain (fixed, NORMAL blend: it sits above the YouTube iframe).
 */
export function Room({ children }: { children: ReactNode }) {
  const { lights } = useTv()
  const x = useMotionValue(typeof window !== 'undefined' ? window.innerWidth * 0.22 : 300)
  const y = useMotionValue(260)
  const sx = useSpring(x, { stiffness: 60, damping: 20, mass: 0.8 })
  const sy = useSpring(y, { stiffness: 60, damping: 20, mass: 0.8 })

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) return
    const onMove = (e: PointerEvent) => {
      x.set(e.clientX)
      y.set(e.clientY + window.scrollY)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [x, y])

  const lamp = useMotionTemplate`radial-gradient(420px circle at ${sx}px ${sy}px, rgba(255, 176, 110, ${lights ? 0.16 : 0.05}), rgba(255, 150, 90, ${lights ? 0.05 : 0.015}) 45%, transparent 70%)`

  return (
    <div className="room relative isolate min-h-screen overflow-x-clip bg-[#0b0a0f]" data-lights={lights}>
      {/* Backdrop: fixed to the viewport so the studio sits still while the desk and content scroll past it */}
      <div aria-hidden className="room-backdrop">
        <img
          src={BACKDROP_LIT}
          alt=""
          decoding="async"
          fetchPriority="high"
          className="room-backdrop-lit"
          onLoad={(e) => e.currentTarget.parentElement?.setAttribute('data-loaded', 'true')}
        />
        <img src={BACKDROP_DARK} alt="" decoding="async" loading="lazy" className="room-backdrop-dark" />
      </div>
      {/* Coloured gel pools, scroll with content */}
      <div aria-hidden className="room-gels pointer-events-none absolute inset-x-0 top-0 h-[140vh]" />
      {/* Pointer practical: a warm tungsten desk lamp */}
      <motion.div aria-hidden className="pointer-events-none absolute inset-0 z-[3]" style={{ background: lamp }} />
      {/* Depth: everything below the set falls off into the dark control room */}
      <div aria-hidden className="room-depth pointer-events-none absolute inset-x-0 bottom-0 top-[100vh]" />
      <div aria-hidden className="room-vignette" />
      <div className="relative z-10">{children}</div>
      {/* Grain over everything, including the set and posters: one overlay unifies the frame */}
      <div aria-hidden className="room-grain" />
    </div>
  )
}
