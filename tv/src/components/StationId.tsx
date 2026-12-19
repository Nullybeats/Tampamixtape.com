import { useTv } from '../context/TvContext'

/** Station identification under the neon sign: who you are watching, and that it is live. */
export function StationId() {
  const { powered } = useTv()
  return (
    <div className="station-id">
      <p className="station-id-name font-display">
        <span className="station-id-lamp" data-on={powered} aria-hidden /> Tampa Mixtape TV
      </p>
      <p className="station-id-tag font-led">ALWAYS ON. ALWAYS LOCAL.</p>
      <p className="station-id-pitch">Local music. Real channels. 24/7. Everyone tunes into the same broadcast.</p>
    </div>
  )
}
