/** Every time on the TV is Tampa time, whoever is watching. */
export const TAMPA_TZ = 'America/New_York'

/** "12:34" or "1:02:03" */
export function formatRemaining(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const mm = h > 0 ? String(m).padStart(2, '0') : String(m)
  return `${h > 0 ? `${h}:` : ''}${mm}:${String(sec).padStart(2, '0')}`
}

/** "8:52 PM" in Tampa time. */
export function formatAirTime(date: Date): string {
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: TAMPA_TZ })
}

/** "8:52:07 PM" for the on-screen clock. */
export function formatClock(date: Date): string {
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit', timeZone: TAMPA_TZ })
}

/** "Sunday, December 14, 2026" */
export function formatGuideDate(date: Date): string {
  return date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: TAMPA_TZ })
}
