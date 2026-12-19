import type { Channel } from '../types'
import { TAMPA_TZ } from '../lib/time'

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

/** Start of the 10-minute slot containing `nowMs`. Tampa's offset is whole hours, so UTC minutes line up. */
export function slotFloor(nowMs: number): number {
  return Math.floor(nowMs / SLOT_MS) * SLOT_MS
}

/** "2:10 AM" style slot label in Tampa time. */
export function formatSlot(ms: number): string {
  return new Date(ms).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: TAMPA_TZ }).toUpperCase()
}

/** "(2:13)" style parenthesised start time; no AM/PM, as on the original. */
export function formatStartShort(ms: number): string {
  return new Date(ms).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: TAMPA_TZ }).replace(/\s?[AP]M$/i, '')
}
