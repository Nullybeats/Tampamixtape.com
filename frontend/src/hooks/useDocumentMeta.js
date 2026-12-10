import { useEffect } from 'react'

const DEFAULTS = {
  title: 'Tampa Mixtape — Tampa Bay\'s Music Radar',
  description: 'Discover Tampa Bay\'s hottest artists. Artist rankings, new releases, and music discovery powered by Apple Music.',
  image: 'https://tampamixtape.com/og-image.png',
  url: 'https://tampamixtape.com/',
  type: 'website',
}

// Update a meta tag, creating it when the document doesn't have one yet.
function setMeta(selector, content, { attr = 'content', create } = {}) {
  if (content == null) return
  let element = document.querySelector(selector)
  if (!element && create) {
    element = document.createElement('meta')
    Object.entries(create).forEach(([k, v]) => element.setAttribute(k, v))
    document.head.appendChild(element)
  }
  if (element) element.setAttribute(attr, content)
}

function setCanonical(href) {
  let link = document.querySelector('link[rel="canonical"]')
  if (!href) {
    if (link) link.remove()
    return
  }
  if (!link) {
    link = document.createElement('link')
    link.setAttribute('rel', 'canonical')
    document.head.appendChild(link)
  }
  link.setAttribute('href', href)
}

const JSONLD_ID = 'page-jsonld'
function setJsonLd(data) {
  const existing = document.getElementById(JSONLD_ID)
  if (!data) {
    if (existing) existing.remove()
    return
  }
  const script = existing || document.createElement('script')
  script.type = 'application/ld+json'
  script.id = JSONLD_ID
  script.textContent = JSON.stringify(data)
  if (!existing) document.head.appendChild(script)
}

/**
 * Custom hook to update document meta tags dynamically
 * Works for search engines that execute JS (like Google)
 * For social crawlers, see middleware.js (Vercel edge) which serves OG tags server-side.
 *
 * @param {object} opts
 * @param {string}  [opts.title]
 * @param {string}  [opts.description]
 * @param {string}  [opts.image]        absolute URL
 * @param {string}  [opts.url]          absolute URL; also used as the canonical URL
 * @param {string}  [opts.type]         og:type (website | article | profile ...)
 * @param {boolean} [opts.canonical]    set <link rel="canonical"> to url (default true when url given)
 * @param {object}  [opts.jsonLd]       JSON-LD structured data object
 */
export function useDocumentMeta({ title, description, image, url, type, canonical = true, jsonLd }) {
  useEffect(() => {
    if (title) {
      document.title = title
      setMeta('meta[name="title"]', title)
      setMeta('meta[property="og:title"]', title)
      setMeta('meta[property="twitter:title"]', title)
    }

    if (description) {
      setMeta('meta[name="description"]', description)
      setMeta('meta[property="og:description"]', description)
      setMeta('meta[property="twitter:description"]', description)
    }

    if (image) {
      setMeta('meta[property="og:image"]', image)
      setMeta('meta[property="twitter:image"]', image)
    }

    if (url) {
      setMeta('meta[property="og:url"]', url)
      setMeta('meta[property="twitter:url"]', url)
      if (canonical) setCanonical(url)
    }

    if (type) {
      setMeta('meta[property="og:type"]', type, { create: { property: 'og:type' } })
    }

    if (jsonLd) setJsonLd(jsonLd)

    // Cleanup - restore defaults when component unmounts
    return () => {
      document.title = DEFAULTS.title
      setMeta('meta[name="title"]', DEFAULTS.title)
      setMeta('meta[name="description"]', DEFAULTS.description)
      setMeta('meta[property="og:title"]', DEFAULTS.title)
      setMeta('meta[property="og:description"]', DEFAULTS.description)
      setMeta('meta[property="og:image"]', DEFAULTS.image)
      setMeta('meta[property="og:url"]', DEFAULTS.url)
      setMeta('meta[property="og:type"]', DEFAULTS.type)
      setMeta('meta[property="og:site_name"]', 'Tampa Mixtape')
      setMeta('meta[property="twitter:title"]', DEFAULTS.title)
      setMeta('meta[property="twitter:description"]', DEFAULTS.description)
      setMeta('meta[property="twitter:image"]', DEFAULTS.image)
      setMeta('meta[property="twitter:url"]', DEFAULTS.url)
      setCanonical(null)
      setJsonLd(null)
    }
  }, [title, description, image, url, type, canonical, jsonLd])
}
