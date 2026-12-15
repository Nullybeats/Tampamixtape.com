import { StaticOverlay } from './StaticOverlay'
import '../styles/tv.css'

interface Props {
  mountRef: React.RefObject<HTMLDivElement | null>
  powered: boolean
  burst: boolean
  showUnmutePrompt: boolean
  channelNumber?: number
  channelName?: string
  showChannelBadge: boolean
  onInteract: () => void
}

/**
 * The picture tube. The chromeless YouTube iframe is mounted behind the bezel,
 * oversized a little so the frame overlaps its edges, with CRT dressing on
 * top: vignette, scanlines, then the curved glass highlights. All pointer
 * events land on the glass, not the iframe.
 */
export function YoutubeScreen({
  mountRef,
  powered,
  burst,
  showUnmutePrompt,
  channelNumber,
  channelName,
  showChannelBadge,
  onInteract,
}: Props) {
  return (
    <div className="tube relative aspect-[4/3] w-full overflow-hidden" onClick={onInteract} role="presentation">
      {/* Video layer */}
      <div className="tube-picture absolute inset-[2px] z-0">
        <div className="crt-power absolute inset-0" data-on={powered}>
          {/* A 16:9 picture sized to cover the 4:3 tube (slight overscan, like a real CRT). */}
          <div className="pointer-events-none absolute left-1/2 top-1/2 h-[118%] w-[157%] -translate-x-1/2 -translate-y-1/2">
            <div ref={mountRef} className="h-full w-full [&_iframe]:h-full [&_iframe]:w-full" />
          </div>
        </div>
      </div>

      {/* Phosphor afterglow when switched off */}
      {!powered && (
        <div aria-hidden className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <span className="phosphor-dot block h-2 w-2 rounded-full bg-white shadow-[0_0_24px_8px_rgba(255,255,255,0.8)]" />
        </div>
      )}

      {/* Picture vignette: the shadow mask darkens toward the corners */}
      <div aria-hidden className="tube-vignette pointer-events-none absolute inset-[2px] z-[15]" />

      <StaticOverlay burst={burst && powered} scanlines={powered} />

      {/* Curved glass: key-light bulge top-left, faint secondary reflection bottom-right */}
      <div aria-hidden className="tube-glass pointer-events-none absolute inset-0 z-[35]" />
      <div aria-hidden className="tube-edge pointer-events-none absolute inset-0 z-[36]" />

      {/* Channel badge, like an old on-screen display */}
      <div
        aria-live="polite"
        className={`pointer-events-none absolute right-[6%] top-[6%] z-40 transition-opacity duration-500 ${
          showChannelBadge && powered ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="font-led text-[clamp(1.4rem,3.6vw,2.6rem)] leading-none text-[#7CFF7C] [text-shadow:0_0_8px_rgba(124,255,124,0.9),2px_2px_0_rgba(0,0,0,0.9)]">
          CH {channelNumber ?? '--'}
        </div>
        {channelName && (
          <div className="mt-1 text-right font-led text-[clamp(0.8rem,1.5vw,1.05rem)] uppercase tracking-widest text-[#7CFF7C]/90 [text-shadow:1px_1px_0_rgba(0,0,0,0.9)]">
            {channelName}
          </div>
        )}
      </div>

      {/* Autoplay policy: we start muted; invite a gesture to unmute. */}
      {showUnmutePrompt && powered && (
        <button
          type="button"
          onClick={onInteract}
          className="absolute inset-x-0 bottom-[7%] z-40 mx-auto flex w-max max-w-[88%] items-center gap-2 rounded-full border border-white/15 bg-black/60 px-4 py-2 text-xs text-white/90 backdrop-blur-sm transition hover:bg-black/75 sm:text-sm"
        >
          <span aria-hidden className="inline-block h-2 w-2 animate-pulse rounded-full bg-coral" />
          Sound is off. Click anywhere on the TV to turn it on.
        </button>
      )}
    </div>
  )
}
