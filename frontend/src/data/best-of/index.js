import { bestOf2026 } from './2026'

/**
 * Registry of annual Best of collections, newest first.
 * To add a year: create ./<year>.js (+ a generated selections file), add it here,
 * drop artwork + share image into public/best-of/<year>/, and add the year to
 * middleware.js BEST_OF_META for social crawlers.
 */
export const bestOfCollections = [bestOf2026]

export function getBestOfCollection(year) {
  return bestOfCollections.find((c) => String(c.year) === String(year)) || null
}

export const SITE_URL = 'https://tampamixtape.com'
