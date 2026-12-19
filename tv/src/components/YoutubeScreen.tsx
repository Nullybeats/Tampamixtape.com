import type { PlayerStatus } from '../hooks/useYoutubePlayer'
import type { NowPlaying } from '../types'
import { LowerThird } from './LowerThird'
import { StaticOverlay } from './StaticOverlay'
import '../styles/tv.css'

interface Props {
  mountRef: React.RefObject<HTMLDivElement | null>
  powered: boolean
  paused: boolean
  burst: boolean
  status: PlayerStatus
  /** Show the TUNE IN prompt (muted and no tap yet, or the browser blocked autoplay). */
  showTuneIn: boolean
  wantsSound: boolean
  cleanPicture: boolean
  nowPlaying: NowPlaying | undefined
  channelNumber?: number
  channelName?: string
  showChannelBadge: boolean
  onInteract: () => void
  onResume: () => void
  onChannelUp: () => void
}

function SpeakerIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" stroke="none" />
      <path d="M16.5 8.5a5 5 0 0 1 0 7" />
      <path d="M19 6a8.5 8.5 0 0 1 0 12" />
    </svg>
  )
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
  paused,
  burst,
  status,
  showTuneIn,
  wantsSound,
  cleanPicture,
  nowPlaying,
  channelNumber,
  channelName,
  showChannelBadge,
  onInteract,
  onResume,
  onChannelUp,
}: Props) {
  const slate = powered && (status === 'error' || status === 'dead')
  return (
    <div className="tube relative aspect-[4/3] w-full overflow-hidden" data-clean={cleanPicture} onClick={onInteract} role="presentation">
      {/* Video layer */}
      <div className="tube-picture absolute inset-[2px] z-0">
        <div className="crt-power absolute inset-0" data-on={powered}>
          {/* A 16:9 picture sized to cover the 4:3 tube (slight overscan, like a real CRT). */}
          <div className="tube-frame pointer-events-none absolute left-1/2 top-1/2 h-[118%] w-[157%] -translate-x-1/2 -translate-y-1/2">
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

      {/* Station slate: covers a failed video while we move on */}
      {slate && (
        <div className="station-slate absolute inset-0 z-[12] flex flex-col items-center justify-center gap-2 text-center" aria-live="polite">
          <p className="station-slate-mark font-display">Tampa Mixtape TV</p>
          {status === 'error' ? (
            <p className="station-slate-msg font-led">WE&rsquo;LL BE RIGHT BACK</p>
          ) : (
            <>
              <p className="station-slate-msg font-led">THIS CHANNEL IS OFF THE AIR</p>
              <button
                type="button"
                className="station-slate-btn font-led"
                onClick={(e) => {
                  e.stopPropagation()
                  onChannelUp()
                }}
              >
                Try the next channel &#9650;
              </button>
            </>
          )}
        </div>
      )}

      {/* Waiting for a tap: hide YouTube's own paused screen behind a standby card */}
      {powered && status === 'blocked' && !slate && (
        <div aria-hidden className="station-standby absolute inset-0 z-[12]">
          <p className="station-slate-mark font-display">Tampa Mixtape TV</p>
          {channelNumber !== undefined && (
            <p className="station-standby-chan font-led">
              CH {channelNumber} {channelName?.toUpperCase()}
            </p>
          )}
        </div>
      )}

      {/* Picture vignette: the shadow mask darkens toward the corners */}
      <div aria-hidden className="tube-vignette pointer-events-none absolute inset-[2px] z-[15]" />

      <StaticOverlay burst={burst && powered} scanlines={powered && !cleanPicture} />

      {/* Curved glass: key-light bulge top-left, faint secondary reflection bottom-right */}
      <div aria-hidden className="tube-glass pointer-events-none absolute inset-0 z-[35]" />
      <div aria-hidden className="tube-edge pointer-events-none absolute inset-0 z-[36]" />

      {/* Artist and song, music-TV style, at the start and end of each video */}
      {powered && !slate && !(showTuneIn && !paused) && <LowerThird nowPlaying={nowPlaying} forceShow={showChannelBadge} channelNumber={channelNumber} channelName={channelName} />}

      {/* Channel badge, like an old on-screen display */}
      <div
        aria-hidden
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

      {/* Paused: the broadcast keeps going without you */}
      {powered && paused && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onResume()
          }}
          className="tune-in absolute left-1/2 top-1/2 z-40 -translate-x-1/2 -translate-y-1/2"
        >
          <span className="tune-in-title font-led">&#9654; PAUSED</span>
          <span className="tune-in-sub">Tap to rejoin the live broadcast</span>
        </button>
      )}

      {/* Autoplay policy: we start muted (or the browser holds playback); one tap fixes both. */}
      {showTuneIn && powered && !paused && !slate && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onInteract()
          }}
          className={`tune-in absolute left-1/2 z-40 -translate-x-1/2 ${status === 'blocked' ? 'top-1/2 -translate-y-1/2' : 'bottom-[8%]'}`}
        >
          <span className="tune-in-title font-led">
            <SpeakerIcon /> TUNE IN
          </span>
          <span className="tune-in-sub">
            {status === 'blocked' ? 'Tap to start the broadcast' : wantsSound ? 'Tap to turn the sound back on' : 'Tap for sound'}
          </span>
        </button>
      )}
    </div>
  )
}
