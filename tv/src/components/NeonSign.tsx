import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useTv } from '../context/TvContext'
import '../styles/wall.css'

const CORAL = { tube: '#ff656c', core: '#ffe9e8', ambient: 'rgba(255,101,108,0.22)' }
const CYAN = { tube: '#46e3ff', core: '#eafcff', ambient: 'rgba(70,227,255,0.22)' }

interface WordProps {
  text: string
  y: number
  size: number
  textLength: number
  letterSpacing?: number
  /** Index of a letter whose tube flickers on its own. */
  flicker?: number
}

const CX = 220

function wordAttrs({ y, size, textLength, letterSpacing }: WordProps) {
  return {
    x: CX,
    y,
    fontSize: size,
    textAnchor: 'middle' as const,
    textLength,
    lengthAdjust: 'spacingAndGlyphs' as const,
    style: letterSpacing ? { letterSpacing } : undefined,
  }
}

/** The word split so one letter can carry its own flicker animation. */
function Letters({ text, flicker, cls }: { text: string; flicker?: number; cls: string }) {
  if (flicker == null) return <>{text}</>
  return (
    <>
      <tspan>{text.slice(0, flicker)}</tspan>
      <tspan className={cls}>{text[flicker]}</tspan>
      <tspan>{text.slice(flicker + 1)}</tspan>
    </>
  )
}

/** Unlit glass tube: visible on its own when the sign is off. */
function GlassWord(p: WordProps) {
  return (
    <text {...wordAttrs(p)} className="neon-text neon-glass">
      {p.text}
    </text>
  )
}

/** Lit tube stack: wide ambient glow, mid glow, tube body, near-white core. */
function LitWord(p: WordProps & { color: typeof CORAL }) {
  const a = wordAttrs(p)
  return (
    <>
      <text {...a} className="neon-text" fill={p.color.tube} opacity={0.22} filter="url(#neon-blur-wide)">
        <Letters text={p.text} flicker={p.flicker} cls="neon-flicker-glow" />
      </text>
      <text {...a} className="neon-text" fill={p.color.tube} opacity={0.55} filter="url(#neon-blur-mid)">
        <Letters text={p.text} flicker={p.flicker} cls="neon-flicker-glow" />
      </text>
      <text {...a} className="neon-text" fill={p.color.tube} stroke={p.color.tube} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" paintOrder="stroke">
        <Letters text={p.text} flicker={p.flicker} cls="neon-flicker" />
      </text>
      <text {...a} className="neon-text" fill={p.color.core} opacity={0.95}>
        <Letters text={p.text} flicker={p.flicker} cls="neon-flicker" />
      </text>
    </>
  )
}

const TAMPA: WordProps = { text: 'TAMPA', y: 112, size: 70, textLength: 356, flicker: 4 }
const MIXTAPE: WordProps = { text: 'MIXTAPE', y: 160, size: 34, textLength: 340, letterSpacing: 4 }

/** Unlit electrode at the end of a tube run, with its rubber boot. */
function Electrode({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-2} y={-3} width={14} height={6} rx={3} fill="#0d0d0f" />
      <rect x={0} y={-1.6} width={10} height={3.2} rx={1.6} fill="#1a1a1a" stroke="#2a2a2d" strokeWidth={0.5} />
    </g>
  )
}

/** Small clear glass support where the tube is tied to the board. */
function Support({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-1.5} y={0} width={3} height={5} fill="#8e8f94" rx={0.5} />
      <rect x={-1.5} y={0} width={3} height={1} fill="#e6e6ea" opacity={0.7} />
    </g>
  )
}

/**
 * The "TAMPA MIXTAPE" neon on the wall: coral and cyan glass tubes on a dark
 * acrylic board, hung from two screws. Click to switch it (and the room lights)
 * on or off. The second A has a loose electrode and flickers.
 */
export function NeonSign({ className = '' }: { className?: string }) {
  const { lights, toggleLights } = useTv()
  // Re-key the lit group whenever the sign comes on so the ignition animation replays.
  const [ignition, setIgnition] = useState(0)
  useEffect(() => {
    if (lights) setIgnition((n) => n + 1)
  }, [lights])

  return (
    <motion.button
      type="button"
      onClick={toggleLights}
      aria-pressed={lights}
      aria-label={lights ? 'Turn the neon sign off' : 'Turn the neon sign on'}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className={`group relative select-none outline-none focus-visible:ring-2 focus-visible:ring-coral/60 ${className}`}
    >
      {/* Glow thrown onto the wall behind the sign */}
      <span
        aria-hidden
        className="neon-wall-glow -z-10 rounded-full"
        style={{ left: '8%', right: '8%', top: '18%', height: '38%', background: CORAL.tube, opacity: lights ? 0.35 : 0 }}
      />
      <span
        aria-hidden
        className="neon-wall-glow -z-10 rounded-full"
        style={{ left: '12%', right: '12%', top: '58%', height: '20%', background: CYAN.tube, opacity: lights ? 0.3 : 0 }}
      />

      <svg className="neon-svg" viewBox="0 0 440 216" data-lit={lights} aria-hidden focusable="false">
        <defs>
          <filter id="neon-blur-wide" x="-30%" y="-80%" width="160%" height="260%">
            <feGaussianBlur stdDeviation="12" />
          </filter>
          <filter id="neon-blur-mid" x="-20%" y="-60%" width="140%" height="220%">
            <feGaussianBlur stdDeviation="4.5" />
          </filter>
          <filter id="neon-board-shadow" x="-10%" y="-10%" width="120%" height="130%">
            <feDropShadow dx="0" dy="6" stdDeviation="7" floodColor="#000" floodOpacity="0.5" />
          </filter>
          <filter id="neon-board-noise" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" result="n" />
            <feColorMatrix in="n" values="0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.55  0 0 0 0.06 0" />
          </filter>
          <radialGradient id="neon-screw" cx="35%" cy="30%" r="70%">
            <stop offset="0" stopColor="#e6e6ea" />
            <stop offset="0.6" stopColor="#8e8f94" />
            <stop offset="1" stopColor="#3b3b3f" />
          </radialGradient>
          <linearGradient id="neon-board-sheen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.05" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#fff" stopOpacity="0.025" />
          </linearGradient>
        </defs>

        {/* Hanging hardware: screws + chains */}
        <circle cx={70} cy={6} r={3.2} fill="url(#neon-screw)" />
        <circle cx={370} cy={6} r={3.2} fill="url(#neon-screw)" />
        <line x1={70} y1={8} x2={70} y2={44} stroke="#8e8f94" strokeWidth={1.4} strokeDasharray="3 1.5" />
        <line x1={370} y1={8} x2={370} y2={44} stroke="#8e8f94" strokeWidth={1.4} strokeDasharray="3 1.5" />

        {/* Dark acrylic backing board */}
        <g filter="url(#neon-board-shadow)">
          <rect x={18} y={44} width={404} height={132} rx={2} fill="#15161a" />
        </g>
        <rect x={18} y={44} width={404} height={132} rx={2} fill="url(#neon-board-sheen)" />
        <rect x={18} y={44} width={404} height={132} rx={2} filter="url(#neon-board-noise)" opacity={0.9} />
        <rect x={18.5} y={44.5} width={403} height={131} rx={2} fill="none" stroke="#2c2c30" strokeWidth={1} />

        {/* Wiring behind the letters to the transformer */}
        <g fill="none" stroke="#26262a" strokeWidth={1}>
          <polyline points="41,74 41,168 372,186" />
          <polyline points="402,74 408,168 408,186" />
          <polyline points="54,146 54,170 372,188" />
          <polyline points="388,146 396,186" />
        </g>

        {/* Glass tube supports */}
        {[58, 128, 206, 288, 372].map((x) => (
          <Support key={`t${x}`} x={x} y={108} />
        ))}
        {[64, 150, 236, 320, 386].map((x) => (
          <Support key={`m${x}`} x={x} y={157} />
        ))}

        {/* Unlit glass (always present) */}
        <GlassWord {...TAMPA} />
        <GlassWord {...MIXTAPE} />

        {/* Lit tubes */}
        {lights && (
          <g key={ignition} className="neon-ignite">
            <LitWord {...TAMPA} color={CORAL} />
            <LitWord {...MIXTAPE} color={CYAN} />
          </g>
        )}

        {/* Specular highlights on the glass at bends */}
        <g fill="#fff" opacity={lights ? 0.85 : 0.25}>
          <circle cx={72} cy={66} r={1.2} />
          <circle cx={222} cy={64} r={1.2} />
          <circle cx={360} cy={66} r={1.2} />
          <circle cx={118} cy={138} r={1} />
          <circle cx={318} cy={138} r={1} />
        </g>

        {/* Electrodes at the start and end of each color run */}
        <Electrode x={34} y={72} />
        <Electrode x={396} y={72} />
        <Electrode x={46} y={144} />
        <Electrode x={384} y={144} />

        {/* Transformer box + cord */}
        <rect x={372} y={180} width={36} height={14} rx={1.5} fill="#141416" stroke="#232326" strokeWidth={0.8} />
        <circle cx={378} cy={187} r={1.3} fill={lights ? '#ff2a1f' : '#4a1512'} />
        <text x={384} y={189.6} fontSize={6} fill="#8a8a8e" fontFamily="Inter, system-ui, sans-serif" fontWeight={600} letterSpacing={0.3}>
          12kV
        </text>
        <path d="M390 194 C 390 202, 392 208, 390 216" fill="none" stroke="#0f0f11" strokeWidth={1.6} />
      </svg>
    </motion.button>
  )
}
