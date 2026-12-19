import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { scheduleWindow, type Airing } from '../lib/schedule'
import { formatAirTime, formatClock, formatRemaining } from '../lib/time'
import type { Channel } from '../types'
import { MINUTE_MS, SLOT_MS, formatSlot, formatStartShort, shortName, slotFloor, splitTitle } from './guideUtils'

interface Props {
  channels: Channel[]
  activeNumber: number | undefined
  now: number
  compact: boolean
  onTune: (number: number) => void
}

const STEP_MS = 5000
const FILLS = ['cyan', 'maroon', 'brown'] as const

/** Bottom half of the listings screen: the scrolling grid. */
export function GuideGrid({ channels, activeNumber, now, compact, onTune }: Props) {
  const reduced = useReducedMotion() ?? false
  // Mobile gets a single 10-minute slot so every minute is ~27px wide and titles stay legible.
  const slots = compact ? 1 : 3
  const cols = slots * 10
  const visibleRows = compact ? 3 : 4
  const winStart = slotFloor(now)
  const winEnd = winStart + slots * SLOT_MS

  const rows = useMemo(
    () =>
      channels.map((channel) => ({
        channel,
        airings: scheduleWindow(channel, winStart, winEnd),
      })),
    [channels, winStart, winEnd],
  )

  // ---- auto-scroll ----
  const n = channels.length
  const canScroll = n > visibleRows
  // Start the loop on the tuned channel so it is on top when the guide opens.
  const activeIdx = Math.max(0, channels.findIndex((c) => c.number === activeNumber))
  const [rawOffset, setOffset] = useState(activeIdx)
  const [info, setInfo] = useState<{ channel: Channel; airing: Airing } | null>(null)
  const [snap, setSnap] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [manualPaused, setManualPaused] = useState(false)
  const lastActive = useRef(activeNumber)
  useEffect(() => {
    if (lastActive.current === activeNumber) return
    lastActive.current = activeNumber
    setSnap(true)
    setOffset(activeIdx)
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => setSnap(false)))
  }, [activeNumber, activeIdx])
  const expanded = reduced || manualPaused || focused || !canScroll
  const offset = expanded ? 0 : rawOffset
  const running = !expanded && !hovered
  const stepTimer = useRef<number | null>(null)

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => setOffset((o) => o + 1), STEP_MS)
    return () => window.clearInterval(id)
  }, [running])

  // When the first copy has fully scrolled by, jump back to 0 with no transition.
  useEffect(() => {
    if (offset < n || n === 0) return
    stepTimer.current = window.setTimeout(() => {
      setSnap(true)
      setOffset(0)
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => setSnap(false)))
    }, 520)
    return () => {
      if (stepTimer.current) window.clearTimeout(stepTimer.current)
    }
  }, [offset, n])

  const onPointerEnter = useCallback((e: React.PointerEvent) => {
    if (e.pointerType === 'mouse') setHovered(true)
  }, [])
  const onPointerLeave = useCallback((e: React.PointerEvent) => {
    if (e.pointerType === 'mouse') setHovered(false)
  }, [])
  const onTouchStart = useCallback(() => setManualPaused(true), [])
  // Only keyboard focus expands the grid; a mouse click must not shift rows under the pointer.
  const onFocus = useCallback((e: React.FocusEvent) => {
    const el = e.target as HTMLElement
    if (el.matches(':focus-visible')) setFocused(true)
  }, [])
  const onBlur = useCallback((e: React.FocusEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false)
  }, [])

  const headerSlots = Array.from({ length: slots }, (_, i) => winStart + i * SLOT_MS)
  const paused = !running

  const describe = (a: Airing) => `${a.video.title} · ${formatAirTime(new Date(a.startMs))} · ${formatRemaining(a.video.durationSeconds)}`

  const renderRow = (row: (typeof rows)[number], i: number, ghost: boolean) => {
    const { channel, airings } = row
    const fill = FILLS[i % FILLS.length]
    const active = channel.number === activeNumber
    const tab = ghost ? -1 : 0
    return (
      <div
        key={`${ghost ? 'g' : 'r'}-${channel.number}`}
        className={`guide-row guide-fill-${fill}${active ? ' is-active' : ''}`}
        aria-hidden={ghost || undefined}
        role="group"
        aria-label={`Channel ${channel.number}, ${channel.name}${active ? ', now watching' : ''}`}
      >
        <button
          type="button"
          className="guide-cell guide-chan"
          onClick={() => onTune(channel.number)}
          aria-label={`Tune to channel ${channel.number}, ${channel.name}`}
          tabIndex={tab}
        >
          {active && <span className="guide-on-tag">ON</span>}
          <span className="guide-chan-num">{channel.number}</span>
          <span className="guide-chan-name">{shortName(channel)}</span>
        </button>
        <span className="guide-programs" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {airings.length === 0 && (
            <span className="guide-cell guide-prog" style={{ gridColumn: `1 / ${cols + 1}` }}>
              <span className="guide-prog-text">Off the air</span>
            </span>
          )}
          {airings.map((a) => {
            const startCol = Math.max(0, Math.round((a.startMs - winStart) / MINUTE_MS))
            const endCol = Math.min(cols, Math.round((a.endMs - winStart) / MINUTE_MS))
            if (endCol <= startCol) return null
            const before = a.startMs < winStart
            const after = a.endMs > winEnd
            const span = endCol - startCol
            // Narrow-cell rules: <=2 min is a text-less block (full title in the tooltip),
            // <=4 min only the quoted song, wider cells the full "Artist — Song" title.
            const showText = span >= 3
            const showChevrons = span >= 2
            const midSlot = showText && !before && (a.startMs - winStart) % SLOT_MS !== 0
            const { song } = splitTitle(a.video.title)
            const narrow = span <= 4
            const label = narrow && song ? song : a.video.title
            const airingNow = a.startMs <= now && now < a.endMs
            const onNow = active && airingNow
            const future = a.startMs > now
            return (
              <button
                type="button"
                key={`${a.index}-${a.startMs}`}
                className={`guide-cell guide-prog${onNow ? ' is-now' : ''}${future ? ' is-future' : ''}${narrow ? ' is-narrow' : ''}${before && showChevrons ? ' has-prev' : ''}${after && showChevrons ? ' has-next' : ''}`}
                style={{ gridColumn: `${startCol + 1} / ${endCol + 1}` }}
                title={describe(a)}
                tabIndex={tab}
                aria-label={`${future ? 'Coming up' : 'On now'} on channel ${channel.number}: ${describe(a)}`}
                onClick={() => {
                  if (future) setInfo({ channel, airing: a })
                  else {
                    setInfo(null)
                    onTune(channel.number)
                  }
                }}
              >
                {before && showChevrons && <span className="guide-chev guide-chev-l" aria-hidden />}
                {showText ? (
                  <span className="guide-prog-text">
                    {midSlot && <span className="guide-prog-time">({formatStartShort(a.startMs)}) </span>}
                    <span className="guide-quoted">"{label}"</span>
                  </span>
                ) : null}
                {after && showChevrons && <span className="guide-chev guide-chev-r" aria-hidden />}
              </button>
            )
          })}
        </span>
      </div>
    )
  }

  const nowFrac = Math.min(1, Math.max(0, (now - winStart) / (winEnd - winStart)))

  return (
    <div
      className={`guide-grid${expanded ? ' is-expanded' : ''}`}
      style={{ ['--guide-visible' as string]: visibleRows }}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      onTouchStart={onTouchStart}
      onFocus={onFocus}
      onBlur={onBlur}
    >
      <div className="guide-head" role="presentation">
        <div className="guide-cell guide-head-cell guide-clock">
          <time dateTime={new Date(now).toISOString()}>{formatClock(new Date(now)).replace(/\s?[AP]M$/i, '')}</time>
          {canScroll && !reduced && (
            <button
              type="button"
              className="guide-toggle"
              aria-pressed={manualPaused}
              aria-label={manualPaused ? 'Resume guide scrolling' : 'Pause guide scrolling'}
              title={manualPaused ? 'Resume scrolling' : 'Pause scrolling'}
              onClick={() => setManualPaused((p) => !p)}
            >
              {manualPaused ? (
                <svg viewBox="0 0 10 10" width="11" height="11" aria-hidden><path d="M2 1l7 4-7 4z" fill="currentColor" /></svg>
              ) : (
                <svg viewBox="0 0 10 10" width="11" height="11" aria-hidden><path d="M2 1h2.3v8H2zM5.7 1H8v8H5.7z" fill="currentColor" /></svg>
              )}
            </button>
          )}
        </div>
        <div className="guide-head-slots" style={{ gridTemplateColumns: `repeat(${slots}, minmax(0, 1fr))` }}>
          {headerSlots.map((ms) => (
            <div key={ms} className="guide-cell guide-head-cell">
              {formatSlot(ms)}
            </div>
          ))}
        </div>
      </div>

      <div className="guide-viewport" data-paused={paused || undefined}>
        <div
          className={`guide-track${snap ? ' is-snapping' : ''}`}
          style={{ transform: expanded ? undefined : `translateY(calc(-1 * ${offset} * var(--guide-row-pitch)))` }}
        >
          {rows.map((row, i) => renderRow(row, i, false))}
          {!expanded && rows.map((row, i) => renderRow(row, i, true))}
        </div>
      </div>

      {/* NOW: where the broadcast is in the grid */}
      <div aria-hidden className="guide-now-line" style={{ ['--now' as string]: nowFrac }}>
        <span className="guide-now-tag">NOW</span>
      </div>

      {info && (
        <div className="guide-info" role="status">
          <p>
            <span className="guide-info-when">
              CH {info.channel.number} &middot; {formatAirTime(new Date(info.airing.startMs))}
            </span>{' '}
            &ldquo;{info.airing.video.title}&rdquo; &middot; {formatRemaining(info.airing.video.durationSeconds)}
          </p>
          <div className="guide-info-actions">
            <button type="button" onClick={() => { onTune(info.channel.number); setInfo(null) }}>
              Tune to CH {info.channel.number}
            </button>
            <button type="button" onClick={() => setInfo(null)} aria-label="Close">
              &times;
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
