interface Props {
  /** Show the full-screen static burst (channel change). */
  burst: boolean
  /** Render persistent scanlines + vignette. */
  scanlines?: boolean
}

/**
 * CRT dressing layered above the video: permanent scanlines/vignette and a
 * brief burst of "snow" when the channel changes.
 */
export function StaticOverlay({ burst, scanlines = true }: Props) {
  return (
    <>
      {scanlines && (
        <div aria-hidden className="scanlines pointer-events-none absolute inset-0 z-20 opacity-70" />
      )}
      <div
        aria-hidden
        className={`tv-static pointer-events-none absolute inset-0 z-30 transition-opacity duration-100 ${
          burst ? 'opacity-95' : 'opacity-0'
        }`}
      />
    </>
  )
}
