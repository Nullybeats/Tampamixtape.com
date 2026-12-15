import type { Channel } from '../types'

export const SLOT_MS = 10 * 60_000
export const MINUTE_MS = 60_000

const SHORT_NAMES: Record<string, string> = {
  'Tampa Hip-Hop': 'HIP-HOP',
  'R&B & Soul': 'R&B',
  'Best of 2026': 'BEST 26',
  'Rock & Alternative': 'ROCK',
  'Indie & Pop': 'INDIE',
  'Late Night': 'LATE NT',
  Underground: 'UNDRGRND',
  'Tampa Heavy': 'HEAVY',
}

/** ~8 character label for the channel cell, like "HOT CH" on a listings channel. */
export function shortName(channel: Channel): string {
  if (channel.shortName) return channel.shortName.toUpperCase()
  const known = SHORT_NAMES[channel.name]
  if (known) return known
  const stripped = channel.name
    .replace(/\b(tampa|and|the|of)\b/gi, ' ')
    .replace(/&/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  const words = stripped.split(' ').filter(Boolean)
  const base = words.length > 1 && words.join(' ').length > 8 ? words[0] : words.join(' ')
  return (base || channel.name).toUpperCase().slice(0, 8)
}

/** "Rico Dream$ — Sak Chasin' (feat. Babii J)" -> { artist, song }. */
export function splitTitle(title: string): { artist: string; song: string } {
  const m = title.split(/\s+[—–-]\s+/)
  if (m.length >= 2) return { artist: m[0].trim(), song: m.slice(1).join(' - ').trim() }
  return { artist: title.trim(), song: '' }
}

/** Start of the 10-minute slot containing `nowMs`, in local time. */
export function slotFloor(nowMs: number): number {
  const d = new Date(nowMs)
  d.setSeconds(0, 0)
  d.setMinutes(Math.floor(d.getMinutes() / 10) * 10)
  return d.getTime()
}

/** "2:10 AM" style slot label in local time. */
export function formatSlot(ms: number): string {
  return new Date(ms).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }).toUpperCase()
}

/** "(2:13)" style parenthesised start time; no AM/PM, as on the original. */
export function formatStartShort(ms: number): string {
  const d = new Date(ms)
  const h = d.getHours() % 12 || 12
  return `${h}:${String(d.getMinutes()).padStart(2, '0')}`
}
