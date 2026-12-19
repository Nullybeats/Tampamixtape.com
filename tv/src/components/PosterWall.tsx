import { motion } from 'framer-motion'
import { useTv } from '../context/TvContext'
import { track } from '../lib/analytics'
import '../styles/wall.css'
import { asset } from '../lib/asset'

type PinColor = 'red' | 'yellow' | 'blue'

interface Poster {
  id: string
  label: string
  href: string
  /** Fixed tilt in degrees (not random, so the wall is stable between renders). */
  rotate: number
  /** Two pins at the top corners, or a single tape strip. */
  fastener: { kind: 'pins'; colors: [PinColor, PinColor] } | { kind: 'tape' }
  className: string
  render: () => React.ReactNode
}

const SITE = 'https://tampamixtape.com'

function Pin({ color, side }: { color: PinColor; side: 'left' | 'right' }) {
  return (
    <span aria-hidden className="pin" style={{ top: 6, [side]: 9 }}>
      <span className="pin-pucker" />
      <span className="pin-needle" />
      <span className={`pin-head pin-head--${color}`} />
    </span>
  )
}

const posters: Poster[] = [
  {
    id: 'best-of',
    label: 'Best of 2026',
    href: `${SITE}/best-of/2026`,
    rotate: -2.5,
    fastener: { kind: 'pins', colors: ['red', 'red'] },
    // 11x17 offset print, glossy stock, full-bleed dark field with a white print margin
    className: 'poster-sheet poster-sheet--gloss poster-sheet--offset aspect-[11/17] w-[128px] sm:w-[190px]',
    render: () => (
      <div className="poster-content flex h-full flex-col p-[5px] sm:p-[7px]">
        <div className="flex flex-1 flex-col bg-[#121016] p-2 text-white sm:p-3">
          <img
            src={asset("/posters/best-of-2026.jpg")}
            alt=""
            width={640}
            height={640}
            className="block aspect-square w-full object-cover"
            style={{ filter: 'saturate(1.12) contrast(1.06)' }}
          />
          <p className="misregister-strong mt-2 font-headline text-[26px] font-black leading-[0.9] tracking-tight text-coral sm:mt-3 sm:text-[38px]">
            100
            <br />
            SONGS
          </p>
          <p className="mt-auto pt-2 font-sans text-[6px] font-semibold uppercase tracking-[0.22em] text-white/70 sm:text-[8px]">
            100 artists · one year of Tampa Bay
          </p>
          <p className="font-sans text-[5.5px] uppercase tracking-[0.18em] text-white/35 sm:text-[7px]">tampamixtape.com</p>
        </div>
      </div>
    ),
  },
  {
    id: 'hot100',
    label: 'Tampa Hot 100',
    href: SITE,
    rotate: 2,
    fastener: { kind: 'pins', colors: ['yellow', 'blue'] },
    // 18x24 Memphis card
    className: 'poster-sheet poster-sheet--gloss poster-sheet--offset aspect-[3/4] w-[108px] sm:w-[150px]',
    render: () => (
      <div className="poster-content flex h-full flex-col p-[5px] sm:p-[7px]">
        <div className="wall-memphis flex flex-1 flex-col justify-between p-2 text-[#1a1026] sm:p-3">
          <p className="font-sans text-[8px] font-black uppercase tracking-[0.28em] sm:text-[10px]">Tampa</p>
          <div>
            <p className="misregister-strong font-sans text-[34px] font-black leading-[0.85] tracking-[-0.04em] sm:text-[48px]">HOT</p>
            <p className="misregister-strong font-sans text-[40px] font-black leading-[0.85] tracking-[-0.05em] sm:text-[58px]">100</p>
          </div>
          <div className="squiggle" aria-hidden />
          <p className="font-marker text-[9px] leading-tight text-[#1a1026]/85 sm:text-[11px]">who's climbing this week?</p>
        </div>
        {/* Postcard stamp and postmark: a souvenir from Tampa Bay */}
        <span className="postcard-stamp" aria-hidden>
          <span>TAMPA BAY</span>
          <b>33¢</b>
        </span>
      </div>
    ),
  },
  {
    id: 'tonight',
    label: 'Tonight in the Bay',
    href: `${SITE}/events`,
    rotate: -1.5,
    fastener: { kind: 'tape' },
    // Xeroxed 11x17 show flyer on aged paper
    className: 'poster-sheet poster-sheet--aged aspect-[11/17] w-[120px] sm:w-[160px]',
    render: () => (
      <div className="poster-content flex h-full flex-col p-3 text-[#1b1b1b] sm:p-4">
        <p className="hotel-letterhead" aria-hidden>
          Gulf Breeze Motor Inn &middot; Front Desk
        </p>
        <p className="font-typewriter text-[22px] leading-none tracking-tight sm:text-[30px]">TONIGHT</p>
        <p className="font-typewriter text-[10px] leading-tight uppercase tracking-[0.2em] sm:text-[12px]">in the Bay</p>
        <p className="-rotate-3 mt-1 font-marker text-[13px] leading-none text-[#1b2a6b] sm:text-[16px]">every nite!</p>
        <hr className="my-2 border-t-2 border-[#1b1b1b]" />
        <p className="font-typewriter text-[9px] leading-[1.5] sm:text-[11px]">
          CROWBAR
          <br />
          ORPHEUM
          <br />
          JANNUS LIVE
          <br />
          THE RITZ
          <br />
          HOOCH &amp; HIVE
        </p>
        <hr className="my-2 border-t border-[#1b1b1b]/70" />
        <p className="mt-auto font-marker text-[9px] leading-tight text-[#1b2a6b] sm:text-[11px]">every local show, one list →</p>
        <span className="poster-halftone" aria-hidden />
        <span className="poster-toner" aria-hidden />
      </div>
    ),
  },
]

/** Posters push-pinned to the wall. Each lifts off the wall on hover and opens the site. */
export function PosterWall({ className = '', variant = 'wall' }: { className?: string; variant?: 'wall' | 'side' }) {
  const { lights } = useTv()
  // On the side of the set only the two small pieces hang, stacked, so nothing crowds the screen.
  const shown = variant === 'side' ? posters.filter((p) => p.id !== 'best-of') : posters
  // Phones: one swipeable row rather than a tall stack.
  const layout =
    variant === 'side'
      ? 'poster-wall--side flex-col items-end gap-5'
      : 'no-scrollbar max-sm:snap-x max-sm:snap-mandatory max-sm:overflow-x-auto max-sm:justify-start max-sm:px-4 max-sm:pb-4 max-sm:pt-3 flex-nowrap items-start justify-center gap-4 sm:gap-3'
  return (
    <div className={`poster-wall flex ${layout} ${lights ? 'poster-rim' : ''} ${className}`}>
      {shown.map((p, i) => (
        <motion.a
          key={p.id}
          href={p.href}
          target="_blank"
          rel="noreferrer"
          aria-label={`Open ${p.label} on tampamixtape.com`}
          onClick={() => track('tv_flyer_clicked', { flyer: p.id })}
          className="poster-link relative flex-none snap-center focus-visible:ring-2 focus-visible:ring-[#ffd23f]"
          initial={{ rotate: p.rotate, y: 0 }}
          whileHover={{ rotate: p.rotate / 3, y: -4, scale: 1.04, zIndex: 10, transition: { type: 'spring', stiffness: 300, damping: 18 } }}
          whileTap={{ scale: 0.98 }}
          style={{
            transformOrigin: '50% 0%',
            marginTop: variant === 'wall' && i === 1 ? 22 : 0,
            // Poster 2 overlaps the pinned corner of poster 1 by ~8% of a sheet width
            // (a px value: a % margin resolves against the whole wall row, not the sheet)
            marginLeft: variant === 'wall' && i === 1 ? -14 : undefined,
            zIndex: i === 1 ? 2 : 1,
          }}
        >
          <div className="poster-tilt">
            <div className={p.className}>
              {p.render()}
              <span className="poster-grain" aria-hidden />
              <span className="poster-curl" aria-hidden />
            </div>
          </div>
          {p.fastener.kind === 'pins' ? (
            <>
              <Pin color={p.fastener.colors[0]} side="left" />
              <Pin color={p.fastener.colors[1]} side="right" />
            </>
          ) : (
            <span aria-hidden className="tape" style={{ top: -5, left: '50%', transform: 'translateX(-50%) rotate(40deg)' }} />
          )}
        </motion.a>
      ))}
      {variant === 'side' && <DoNotDisturb />}
    </div>
  )
}

/** A door hanger left on the dresser's end of the wall. Decoration only. */
function DoNotDisturb() {
  return (
    <div className="dnd-hanger" aria-hidden>
      <span className="dnd-hole" />
      <p className="dnd-please">Please</p>
      <p className="dnd-main">Do Not Disturb</p>
      <p className="dnd-sub">TV in progress</p>
    </div>
  )
}
