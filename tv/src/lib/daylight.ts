/** Light in the room follows the sun over Tampa Bay. */
export type Daylight = 'morning' | 'afternoon' | 'golden' | 'evening' | 'night'

const LAT = 27.95
const LON = -82.46
const RAD = Math.PI / 180

/**
 * Sunrise and sunset for Tampa on the UTC day containing `ms`, as UTC ms.
 * NOAA's low-precision method: good to a few minutes, plenty for lighting.
 */
export function sunTimes(ms: number): { sunrise: number; sunset: number } {
  const day = Math.floor(ms / 86_400_000)
  const n = day - 10_957 + 0.0008 // days since J2000
  const meanNoon = n - LON / 360
  const M = (357.5291 + 0.98560028 * meanNoon) % 360
  const C = 1.9148 * Math.sin(M * RAD) + 0.02 * Math.sin(2 * M * RAD) + 0.0003 * Math.sin(3 * M * RAD)
  const lambda = (M + C + 180 + 102.9372) % 360
  const transit = 2451545 + meanNoon + 0.0053 * Math.sin(M * RAD) - 0.0069 * Math.sin(2 * lambda * RAD)
  const decl = Math.asin(Math.sin(lambda * RAD) * Math.sin(23.44 * RAD))
  const cosH = (Math.sin(-0.833 * RAD) - Math.sin(LAT * RAD) * Math.sin(decl)) / (Math.cos(LAT * RAD) * Math.cos(decl))
  const H = Math.acos(Math.max(-1, Math.min(1, cosH))) / RAD
  const toMs = (jd: number) => (jd - 2440587.5) * 86_400_000
  return { sunrise: toMs(transit - H / 360), sunset: toMs(transit + H / 360) }
}

const MIN = 60_000

export function daylightAt(ms: number): Daylight {
  // The UTC day can start before Tampa's evening ends, so check yesterday's sunset too.
  const today = sunTimes(ms)
  const { sunrise, sunset } = ms < today.sunrise - 6 * 60 * MIN ? sunTimes(ms - 86_400_000) : today
  if (ms < sunrise - 30 * MIN) return 'night'
  if (ms < sunrise + 180 * MIN) return 'morning'
  if (ms < sunset - 75 * MIN) return 'afternoon'
  if (ms < sunset + 20 * MIN) return 'golden'
  if (ms < sunset + 90 * MIN) return 'evening'
  return 'night'
}

export const DAYLIGHT_LABEL: Record<Daylight, string> = {
  morning: 'Morning light',
  afternoon: 'Afternoon sun',
  golden: 'Golden hour',
  evening: 'Evening',
  night: 'Late night',
}
