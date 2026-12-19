import { describe, expect, it } from 'vitest'
import { daylightAt, sunTimes } from './daylight'

const et = (iso: string) => new Date(iso).getTime()
const hm = (ms: number) => new Date(ms).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' })

describe('Tampa daylight', () => {
  it('puts the summer sunset near 8:25 PM and the winter one near 5:40 PM', () => {
    expect(hm(sunTimes(et('2026-06-21T16:00:00Z')).sunset)).toMatch(/^8:(2|3)\d PM$/)
    expect(hm(sunTimes(et('2026-12-21T16:00:00Z')).sunset)).toMatch(/^5:(3|4)\d PM$/)
  })

  it('buckets a December day in Tampa', () => {
    expect(daylightAt(et('2026-12-19T13:00:00Z'))).toBe('morning') // 8:00 AM
    expect(daylightAt(et('2026-12-19T18:00:00Z'))).toBe('afternoon') // 1:00 PM
    expect(daylightAt(et('2026-12-19T22:15:00Z'))).toBe('golden') // 5:15 PM
    expect(daylightAt(et('2026-12-19T23:45:00Z'))).toBe('evening') // 6:45 PM
    expect(daylightAt(et('2026-12-20T02:00:00Z'))).toBe('night') // 9:00 PM
    expect(daylightAt(et('2026-12-20T08:00:00Z'))).toBe('night') // 3:00 AM
  })
})
