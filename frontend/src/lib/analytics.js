import posthog from 'posthog-js'

/**
 * Site analytics (PostHog).
 *
 * Configure with:
 *   VITE_POSTHOG_KEY   — project API key (phc_...). Analytics is a no-op when unset,
 *                        so local dev never sends events.
 *   VITE_POSTHOG_HOST  — optional ingestion host (defaults to the US cloud).
 *
 * Page views are captured automatically, including client-side route changes.
 * Use track() for custom events and trackOutbound() for off-site clicks.
 */
// The project key is public by design (it ships in every PostHog site's HTML and
// can only write events). Production builds fall back to it so analytics doesn't
// silently vanish when the Vercel env var is missing; VITE_POSTHOG_KEY still wins
// when set, and local dev stays off unless the local .env provides a key.
const PRODUCTION_KEY = 'phc_xcwqURwSyA76hiTnLq7PMhLf5r7s6NEKvXcqct8b4K4s'
// Only project keys (phc_...) can write events. A personal key (phx_...) in the
// env var makes ingestion reject everything, so anything else is ignored.
const ENV_KEY = import.meta.env.VITE_POSTHOG_KEY
const VALID_ENV_KEY = typeof ENV_KEY === 'string' && ENV_KEY.startsWith('phc_') ? ENV_KEY : undefined
const KEY = VALID_ENV_KEY || (import.meta.env.PROD ? PRODUCTION_KEY : undefined)
const HOST = import.meta.env.VITE_POSTHOG_HOST || 'https://us.i.posthog.com'

let ready = false

export function initAnalytics() {
  if (ready || !KEY || typeof window === 'undefined') return
  posthog.init(KEY, {
    api_host: HOST,
    defaults: '2026-08-30',
    capture_pageview: 'history_change',
    capture_pageleave: true,
    person_profiles: 'identified_only',
    autocapture: true,
  })
  ready = true
}

export function isAnalyticsEnabled() {
  return ready
}

export function track(event, properties = {}) {
  if (!ready) return
  try {
    posthog.capture(event, properties)
  } catch {
    // never let analytics break the UI
  }
}

/**
 * Record an outbound click (Spotify, Apple Music, YouTube, ...).
 * @param {string} platform  e.g. 'spotify' | 'apple_music' | 'youtube'
 * @param {object} props     context: { url, feature, year, artist, song, placement }
 */
export function trackOutbound(platform, props = {}) {
  track('outbound_click', { platform, ...props })
}

export function identifyUser(id, traits) {
  if (!ready || !id) return
  posthog.identify(id, traits)
}

export function resetAnalytics() {
  if (!ready) return
  posthog.reset()
}
