import type { PostHog } from 'posthog-js'

/**
 * TV analytics (PostHog), same project as the main site.
 * VITE_POSTHOG_KEY wins when it is a project key (phc_...); production builds
 * fall back to the public project key; local dev sends nothing.
 * No autocapture of inputs and no personal data: only the events below.
 */
const PRODUCTION_KEY = 'phc_xcwqURwSyA76hiTnLq7PMhLf5r7s6NEKvXcqct8b4K4s'
const ENV_KEY = import.meta.env.VITE_POSTHOG_KEY as string | undefined
const VALID_ENV_KEY = typeof ENV_KEY === 'string' && ENV_KEY.startsWith('phc_') ? ENV_KEY : undefined
const KEY = VALID_ENV_KEY || (import.meta.env.PROD ? PRODUCTION_KEY : undefined)
const HOST = (import.meta.env.VITE_POSTHOG_HOST as string | undefined) || 'https://us.i.posthog.com'

let ph: PostHog | null = null
let started = false
/** Events fired before the library finishes loading. */
const queue: Array<[string, Record<string, unknown>]> = []

export type TuneVia = 'set' | 'remote' | 'tape' | 'guide' | 'key' | 'link' | 'bar'

/** Loads PostHog after the page is up, so it never delays the picture. */
export function initAnalytics() {
  if (started || !KEY || typeof window === 'undefined') return
  started = true
  void import('posthog-js')
    .then(({ default: posthog }) => {
      posthog.init(KEY, {
        api_host: HOST,
        capture_pageview: true,
        capture_pageleave: true,
        person_profiles: 'identified_only',
        autocapture: false,
      })
      posthog.register({ app: 'tv', device: window.matchMedia('(max-width: 767px)').matches ? 'mobile' : 'desktop' })
      ph = posthog
      for (const [event, props] of queue.splice(0)) posthog.capture(event, props)
    })
    .catch(() => {
      started = false
    })
}

export function track(event: string, properties: Record<string, unknown> = {}) {
  if (!started) return
  try {
    if (ph) ph.capture(event, properties)
    else if (queue.length < 50) queue.push([event, properties])
  } catch {
    // never let analytics break the TV
  }
}
