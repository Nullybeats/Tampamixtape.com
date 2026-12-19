import { useTv } from '../context/TvContext'
import { DAYLIGHT_LABEL } from '../lib/daylight'

/** Station identification under the neon sign: who you are watching, that it is live, and the light outside. */
export function StationId() {
  const { powered, lights, daylight, toggleLights } = useTv()
  return (
    <div className="station-id">
      <p className="station-id-name font-display">
        <span className="station-id-lamp" data-on={powered} aria-hidden /> Tampa Mixtape TV
      </p>
      <p className="station-id-tag font-led">ALWAYS ON. ALWAYS LOCAL.</p>
      <p className="station-id-pitch">Local music. Real channels. 24/7. Everyone tunes into the same broadcast.</p>
      <button type="button" className="station-id-light" onClick={toggleLights} aria-pressed={!lights} title="Room lights (L)">
        {lights ? `${DAYLIGHT_LABEL[daylight]} in Tampa · lights auto` : 'Lights off · tap for Tampa light'}
      </button>
    </div>
  )
}
