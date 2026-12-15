import type { CSSProperties } from 'react'
import type { Channel } from '../types'

/** Brand-evocative label systems (colour blocks + plain type, no logotypes). */
export type Brand = 'tdk' | 'maxell' | 'sony' | 'fuji' | 'house'

export interface TapeLook {
  brand: Brand
  brandName: string
  /** Short brand mark for the 22px-tall spine band. */
  spineBrand: string
  grade: string
  /** Sticker tilt in degrees; nothing hand-applied is square. */
  tilt: number
  ink: string
  /** Scribbled note under the title on the face label. */
  note: string
  sp?: boolean
  masking?: boolean
  /** Resting offset of the tape in the row (px) and lean (deg). */
  dy: number
  lean: number
}

const BRANDS: Record<Brand, { brandName: string; spineBrand: string; grade: string }> = {
  tdk: { brandName: 'TDK', spineBrand: 'TDK', grade: 'HS 120' },
  maxell: { brandName: 'Maxell', spineBrand: 'Maxell', grade: 'T-120' },
  sony: { brandName: 'Sony', spineBrand: 'Sony', grade: 'T-120' },
  fuji: { brandName: 'Fuji', spineBrand: 'Fuji', grade: 'SUPER HG' },
  house: { brandName: 'Tampa Mixtape', spineBrand: 'TM·TV', grade: 'CH·MIX' },
}

/** Hand-written spine titles get abbreviated the way people really do it. */
const SHORT: Record<string, string> = {
  'Rock & Alternative': 'Rock & Alt.',
  'Hip-Hop & Rap': 'Hip-Hop',
}
export function spineTitle(name: string): string {
  if (SHORT[name]) return SHORT[name]
  return name.length > 14 ? name.replace(/ & /g, ' + ').replace(/Alternative/i, 'Alt.') : name
}

const CYCLE: Brand[] = ['tdk', 'maxell', 'sony', 'fuji']
const TILTS = [-0.5, 0.6, -0.3, 0.8, 0.2, -0.7, 0.4, -0.2, 0.5, -0.6]
const DYS = [0, 1, 2, 1, 3, 0, 2, 1, 0, 2]
const NOTES = [
  "don't tape over!!",
  'SP · recorded off air',
  '✶ keep ✶',
  "'86 — late nite",
  'side B is blank',
  'from Marco',
  'EP mode',
  'vol. 2',
]

/** Deterministic per-channel look so the shelf is stable between renders. */
export function lookFor(channel: Channel, index: number): TapeLook {
  const isHouse = /best of/i.test(channel.name)
  const brand: Brand = isHouse ? 'house' : CYCLE[(index - (index > 2 ? 1 : 0)) % CYCLE.length]
  return {
    brand,
    ...BRANDS[brand],
    tilt: TILTS[index % TILTS.length],
    ink: isHouse ? '#e8e8ea' : index % 2 ? '#1b2a6b' : '#202020',
    note: isHouse ? 'the good stuff' : NOTES[index % NOTES.length],
    sp: index % 7 === 3,
    masking: index % 8 === 5,
    dy: DYS[index % DYS.length],
    lean: index % 7 === 3 ? 3 : 0,
  }
}

interface LabelProps {
  look: TapeLook
  title: string
  mode: 'spine' | 'face'
}

/** The paper sticker. Laid out horizontally; the spine rotates it. */
export function TapeLabel({ look, title, mode }: LabelProps) {
  const style = { '--tilt': `${look.tilt}deg`, '--ink': look.ink } as CSSProperties
  return (
    <div className={`vhs-label is-${mode} brand-${look.brand}`} style={style} aria-hidden>
      <div className="lbl-band">
        <span>{mode === 'spine' ? look.spineBrand : look.brandName}</span>
        <span className="lbl-grade">{look.grade}</span>
      </div>
      <div className="lbl-stripe" />
      <div className="lbl-write">
        {!look.masking && <span className="lbl-ink">{mode === 'spine' ? spineTitle(title) : title}</span>}
        {mode === 'face' && !look.masking && <span className="lbl-note">{look.note}</span>}
        {look.sp && mode === 'spine' && <i className="lbl-sp">SP</i>}
      </div>
      {look.masking && (
        <div className="lbl-masking">
          <span className="lbl-ink" style={{ '--ink': '#202020' } as CSSProperties}>
            {mode === 'spine' ? spineTitle(title) : title}
          </span>
        </div>
      )}
      <i className="lbl-peel" />
    </div>
  )
}

/** Six-slot reel hub, drawn over the photo's hubs so the active tape turns. */
export function ReelHub() {
  const slots = Array.from({ length: 6 }, (_, i) => i * 60)
  return (
    <svg viewBox="-50 -50 100 100">
      {slots.map((a) => (
        <rect key={a} x="-4" y="-38" width="8" height="20" rx="4" fill="#3a3a3e" transform={`rotate(${a})`} />
      ))}
    </svg>
  )
}
