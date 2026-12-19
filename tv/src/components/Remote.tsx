import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { useTv } from '../context/TvContext'
import '../styles/wall.css'

type KeyTone = 'default' | 'power' | 'soft'

function Key({ label, onClick, tone = 'default', aria, className = '', pressed }: { label: string; onClick: () => void; tone?: KeyTone; aria?: string; className?: string; pressed?: boolean }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      title={aria ?? label}
      aria-pressed={pressed}
      whileTap={{ scale: 0.94, y: 1 }}
      aria-label={aria ?? label}
      className={`rubber-key h-8 font-led text-base leading-none ${tone === 'power' ? 'rubber-key--power' : ''} ${tone === 'soft' ? 'rubber-key--soft' : ''} ${className}`}
    >
      {label}
    </motion.button>
  )
}

function Label({ children }: { children: string }) {
  return <span className="remote-label block pb-0.5 text-center font-sans font-semibold uppercase">{children}</span>
}

/**
 * A chunky 80s remote lying on the floor. Pick it up and drag it anywhere;
 * the buttons drive the same set as the knobs.
 */
export function Remote({ className = '' }: { className?: string }) {
  const tv = useTv()
  const constraints = useRef<HTMLDivElement | null>(null)
  const [open, setOpen] = useState(false)
  // Start stashed on small screens so it does not sit on top of the set's own controls.
  const [stashed, setStashed] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768)

  if (stashed) {
    return (
      <button
        type="button"
        onClick={() => setStashed(false)}
        className="remote-body fixed bottom-3 right-3 z-50 rounded-[8px] px-3 py-2 font-led text-sm tracking-[0.2em] text-white/80"
        aria-label="Pick up the remote"
      >
        ⏻ REMOTE
      </button>
    )
  }

  return (
    <div ref={constraints} className={`pointer-events-none fixed inset-0 z-50 ${className}`}>
      <motion.div
        drag
        dragConstraints={constraints}
        dragElastic={0.08}
        dragMomentum={false}
        whileDrag={{ scale: 1.03, rotate: 0, boxShadow: '0 30px 50px rgba(0,0,0,0.7)' }}
        initial={{ rotate: -6 }}
        animate={{ rotate: open ? 0 : -6 }}
        className="remote-body pointer-events-auto absolute bottom-6 left-4 w-[112px] cursor-grab touch-none select-none rounded-[12px] px-2 pb-3 pt-1.5 active:cursor-grabbing sm:left-8 sm:w-[128px]"
      >
        {/* Smoked IR window with the emitter LED behind it */}
        <div className="remote-ir relative mx-0.5 h-3 rounded-t-[8px] rounded-b-[3px]">
          <span aria-hidden className="remote-ir-led absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full" />
        </div>

        {/* Brand badge */}
        <div className="mt-1.5 px-1 text-center">
          <span className="remote-badge whitespace-nowrap font-sans text-[7px] font-black uppercase tracking-[0.16em]">Tampa Mixtape</span>
        </div>
        <div className="remote-seam mx-0.5 mt-1.5" aria-hidden />

        {/* Main keys */}
        <div className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1.5">
          <div>
            <Label>power</Label>
            <Key label="⏻" aria={tv.powered ? 'Turn off' : 'Turn on'} onClick={tv.togglePower} tone="power" className="w-full" />
          </div>
          <div>
            <Label>mute</Label>
            <Key label={tv.muted ? '—' : '♪'} aria={tv.muted ? 'Unmute' : 'Mute'} onClick={tv.toggleMute} tone="soft" className="w-full" />
          </div>
          <div className="col-span-2 remote-seam my-0.5" aria-hidden />
          <div>
            <Label>channel</Label>
            <Key label="▲" aria="Channel up" onClick={() => tv.step(1, 'remote')} className="w-full" />
          </div>
          <div>
            <Label>volume</Label>
            <Key label="+" aria="Volume up" onClick={() => tv.setVolume(tv.volume + 10)} className="w-full" />
          </div>
          <Key label="▼" aria="Channel down" onClick={() => tv.step(-1, 'remote')} className="w-full" />
          <Key label="−" aria="Volume down" onClick={() => tv.setVolume(tv.volume - 10)} className="w-full" />
          <div className="col-span-2 remote-seam my-0.5" aria-hidden />
          <div>
            <Label>pause</Label>
            <Key label={tv.paused ? '▶' : '❚❚'} aria={tv.paused ? 'Resume live broadcast (Space)' : 'Pause (Space)'} onClick={tv.togglePause} tone="soft" className="w-full" pressed={tv.paused} />
          </div>
          <div>
            <Label>{tv.canFullscreen ? 'full' : 'theater'}</Label>
            <Key
              label="⛶"
              aria={tv.canFullscreen ? 'Fullscreen (F)' : 'Theater mode (T)'}
              onClick={tv.canFullscreen ? tv.toggleFullscreen : tv.toggleTheater}
              tone="soft"
              className="w-full"
            />
          </div>
        </div>

        <div className="remote-well mt-2 flex gap-1 rounded-[5px] p-0.5">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className="flex-1 rounded-[4px] py-1 font-led text-[11px] tracking-[0.2em] text-white/55 hover:text-white/90"
          >
            {open ? 'LESS' : 'KEYPAD'}
          </button>
          <button
            type="button"
            onClick={() => setStashed(true)}
            aria-label="Put the remote down"
            className="rounded-[4px] px-2 py-1 font-led text-[11px] text-white/40 hover:text-white/80"
          >
            ✕
          </button>
        </div>

        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} className="grid grid-cols-3 gap-1.5 overflow-hidden pt-2">
            {tv.channels.slice(0, 9).map((c) => (
              <Key key={c.number} label={String(c.number)} aria={`Channel ${c.number}: ${c.name}`} onClick={() => tv.tune(c.number, 'remote')} tone="soft" pressed={c.number === tv.activeNumber} />
            ))}
          </motion.div>
        )}

        {/* Battery cover seam */}
        <div className="remote-seam mx-0.5 mt-3" aria-hidden />
        <p className="mt-1 text-right font-sans text-[6px] font-semibold tracking-[0.12em] text-white/30">RM-86</p>
      </motion.div>
    </div>
  )
}
