import { forwardRef } from 'react'
import { MobileControlBar } from './MobileControlBar'
import { PremiereSlate } from './PremiereSlate'
import { SetControls } from './SetControls'
import { YoutubeScreen } from './YoutubeScreen'
import { useTv } from '../context/TvContext'
import { useCompactGuide } from '../hooks/useCompactGuide'
import '../styles/tv.css'
import { asset } from '../lib/asset'
import type { NowPlaying } from '../types'
import { splitTitle } from './guideUtils'

/**
 * Geometry of the rendered monitor plate (public/assets/tv-pvm-*.webp), as
 * percentages of the trimmed image. The screen is a transparent hole in the
 * plate, so the live picture sits BEHIND the image and shows through it.
 * Numbers come from the Blender render script (scratch pvm/plate.json).
 */
const PLATE = {
  aspect: 2084 / 1882,
  // Hole corners: tl 12.95/14.04, tr 87.05/14.04, br 86.31/74.88, bl 13.69/74.88.
  // The picture box is drawn a touch larger than the hole so the bezel edge
  // never shows backdrop through the gap.
  screen: { left: 12.3, top: 13.3, width: 75.4, height: 62.4 },
  // Tally lamp above the tube.
  lamp: { left: 47.6, top: 5.1, width: 4.8, height: 3.6 },
}

/**
 * The set: a 2.5D composite. A photoreal render of a 14-inch studio monitor
 * (CC-BY, see ATTRIBUTION.md) is the plate; the YouTube picture sits behind
 * its transparent screen hole; the monitor's own push buttons, arrow pad,
 * VOLUME knob and power key are live hit areas over the painted ones.
 */
export const TvHardware = forwardRef<HTMLDivElement, { className?: string; nowPlaying?: NowPlaying }>(function TvHardware(
  { className = '', nowPlaying },
  ref,
) {
  const tv = useTv()
  const { channel } = tv
  const compact = useCompactGuide()
  const { artist, song } = splitTitle(nowPlaying?.current.title ?? '')

  return (
    <div ref={ref} className={`tv-set relative mx-auto scroll-mt-6 ${className}`} id="tv">
      {/* Screen light on the wall behind the set */}
      <div aria-hidden className="tv-keylight" />
      <div aria-hidden className="tv-spill" data-on={tv.powered} />

      <div className="tv-plate relative z-[1]" style={{ aspectRatio: PLATE.aspect }}>
        {/* Black backing + live picture, behind the plate's transparent hole */}
        <div
          ref={tv.fullscreenRef}
          className="tv-hole absolute"
          style={{ left: `${PLATE.screen.left}%`, top: `${PLATE.screen.top}%`, width: `${PLATE.screen.width}%`, height: `${PLATE.screen.height}%` }}
          data-on={tv.powered}
        >
          <YoutubeScreen
            mountRef={tv.player.mountRef}
            powered={tv.powered}
            paused={tv.paused}
            burst={tv.burst}
            status={tv.player.status}
            showTuneIn={tv.player.status === 'blocked' || (!tv.interacted && tv.player.ready && tv.muted)}
            wantsSound={tv.player.wantsSound}
            cleanPicture={tv.cleanPicture}
            nowPlaying={nowPlaying}
            channelNumber={channel?.number}
            channelName={channel?.name}
            showChannelBadge={tv.badge}
            onInteract={tv.unmuteFromGesture}
            onResume={tv.togglePause}
            onChannelUp={() => tv.step(1, 'set')}
          />
          <PremiereSlate />
        </div>

        {/* The monitor itself */}
        <img
          src={asset("/assets/tv-pvm-1800.webp")}
          srcSet={`${asset("/assets/tv-pvm-900.webp")} 900w, ${asset("/assets/tv-pvm-1800.webp")} 1800w`}
          sizes="(max-width: 767px) 96vw, 1100px"
          alt=""
          draggable={false}
          fetchPriority="high"
          className="tv-plate-img pointer-events-none absolute inset-0 h-full w-full select-none"
        />

        {/* Tally lamp: lit when the set is on */}
        <span
          aria-hidden
          className="tv-tally absolute"
          data-on={tv.powered}
          style={{ left: `${PLATE.lamp.left}%`, top: `${PLATE.lamp.top}%`, width: `${PLATE.lamp.width}%`, height: `${PLATE.lamp.height}%` }}
        />

        {/* The monitor's own controls, live (desktop: big enough to hit) */}
        {!compact && <SetControls />}
      </div>

      {/* On phones the painted controls are too small to touch: one control bar under the set instead */}
      {compact && <MobileControlBar />}

      {/* Screen readers hear what is on after every change */}
      <p className="sr-only" aria-live="polite">
        {channel ? `Channel ${channel.number}, ${channel.name}${artist ? `: ${artist}${song ? `, ${song}` : ''}` : ''}` : ''}
      </p>

      {/* The desk the set stands on */}
      <div aria-hidden className="tv-desk">
        <div className="tv-desk-edge" />
        <div className="tv-contact" />
        <div className="tv-reflection" data-on={tv.powered} />
      </div>
    </div>
  )
})
