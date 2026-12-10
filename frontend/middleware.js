const API_URL = 'https://tampamixtape-com.onrender.com'
const SITE_URL = 'https://tampamixtape.com'

// Social media crawler user agents
const CRAWLER_USER_AGENTS = [
  'facebookexternalhit',
  'Facebot',
  'Twitterbot',
  'LinkedInBot',
  'WhatsApp',
  'Slackbot',
  'TelegramBot',
  'Discordbot',
  'Pinterest',
  'Embedly',
]

export const config = {
  matcher: ['/:path*'],
}

function isCrawler(userAgent) {
  if (!userAgent) return false
  return CRAWLER_USER_AGENTS.some(crawler =>
    userAgent.toLowerCase().includes(crawler.toLowerCase())
  )
}

// HTML escape to prevent XSS in meta tags
function escapeHtml(str) {
  if (!str) return ''
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
}


// Editorial features with static social metadata. Keep in sync with
// src/data/best-of/<year>.js (seo + shareImage) when adding a year.
const BEST_OF_META = {
  '': {
    title: 'Best of | Tampa Mixtape',
    description: "Tampa Mixtape's annual Best of collections: a permanent archive of the songs and artists that defined each year in Tampa Bay music.",
    image: `${SITE_URL}/best-of/2026/share.jpg`,
    type: 'website',
  },
  '2026': {
    title: 'Best of 2026: The 100 Songs That Defined Our Year | Tampa Mixtape',
    description: "1,947 songs. 232 artists. Nearly 100 hours of Tampa Bay music. Discover Tampa Mixtape's curated selection of 100 favorite songs from 100 local artists in 2026.",
    image: `${SITE_URL}/best-of/2026/share.jpg`,
    type: 'article',
  },
}

function generateStaticOGResponse({ title, description, image, type, pageUrl }) {
  const t = escapeHtml(title)
  const d = escapeHtml(description)
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${t}</title>
  <meta name="title" content="${t}">
  <meta name="description" content="${d}">
  <link rel="canonical" href="${escapeHtml(pageUrl)}">
  <meta property="og:type" content="${escapeHtml(type)}">
  <meta property="og:url" content="${escapeHtml(pageUrl)}">
  <meta property="og:title" content="${t}">
  <meta property="og:description" content="${d}">
  <meta property="og:image" content="${escapeHtml(image)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:site_name" content="Tampa Mixtape">
  <meta property="twitter:card" content="summary_large_image">
  <meta property="twitter:url" content="${escapeHtml(pageUrl)}">
  <meta property="twitter:title" content="${t}">
  <meta property="twitter:description" content="${d}">
  <meta property="twitter:image" content="${escapeHtml(image)}">
</head>
<body><h1>${t}</h1><p>${d}</p><a href="${escapeHtml(pageUrl)}">${escapeHtml(pageUrl)}</a></body>
</html>`
  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
    },
  })
}

// Generate OG meta tag HTML response
function generateOGResponse({ artistName, bio, image, pageUrl }) {
  const escapedName = escapeHtml(artistName)
  const title = `${escapedName} — Tampa Mixtape`
  const description = escapeHtml(bio) || `Discover ${escapedName} on Tampa Mixtape — Tampa Bay's Music Radar`
  const imageUrl = image || 'https://tampamixtape.com/og-image.png'

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <meta name="title" content="${title}">
  <meta name="description" content="${description}">

  <!-- Open Graph / Facebook -->
  <meta property="og:type" content="profile">
  <meta property="og:url" content="${escapeHtml(pageUrl)}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:image" content="${escapeHtml(imageUrl)}">
  <meta property="og:image:width" content="640">
  <meta property="og:image:height" content="640">
  <meta property="og:site_name" content="Tampa Mixtape — Tampa Bay's Music Radar">

  <!-- Twitter -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:url" content="${escapeHtml(pageUrl)}">
  <meta name="twitter:title" content="${title}">
  <meta name="twitter:description" content="${description}">
  <meta name="twitter:image" content="${escapeHtml(imageUrl)}">

  <!-- Redirect regular users to the SPA -->
  <meta http-equiv="refresh" content="0;url=${escapeHtml(pageUrl)}">
</head>
<body>
  <h1>${escapedName}</h1>
  <p>${description}</p>
  <img src="${escapeHtml(imageUrl)}" alt="${escapedName}">
  <a href="${escapeHtml(pageUrl)}">View on Tampa Mixtape</a>
</body>
</html>`

  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  })
}

// Handle /artist/:appleMusicId routes
async function handleArtistPage(appleMusicId) {
  try {
    const response = await fetch(`${API_URL}/api/artists/apple-music/${appleMusicId}/full`, {
      headers: { 'Accept': 'application/json' }
    })

    if (!response.ok) return

    const artist = await response.json()
    if (!artist || !artist.name) return

    return generateOGResponse({
      artistName: artist.name,
      bio: null,
      image: artist.image,
      pageUrl: `https://tampamixtape.com/artist/${appleMusicId}`,
    })
  } catch (error) {
    console.error('Artist page middleware error:', error.message)
    return
  }
}

// Handle /:profileSlug routes
async function handleProfilePage(slug) {
  try {
    const response = await fetch(`${API_URL}/api/profile/${slug}`, {
      headers: { 'Accept': 'application/json' }
    })

    if (!response.ok) return

    const data = await response.json()
    const profile = data.user

    if (!profile) return

    return generateOGResponse({
      artistName: profile.artistName,
      bio: profile.bio,
      image: profile.avatar,
      pageUrl: `https://tampamixtape.com/${slug}`,
    })
  } catch (error) {
    console.error('Profile middleware error:', error.message)
    return
  }
}

export default async function middleware(request) {
  const userAgent = request.headers.get('user-agent') || ''

  // Only intercept for social crawlers
  if (!isCrawler(userAgent)) {
    return
  }

  const url = new URL(request.url)
  const pathname = url.pathname

  // Handle /best-of and /best-of/:year editorial features
  const bestOfMatch = pathname.match(/^\/best-of(?:\/(\d{4}))?\/?$/)
  if (bestOfMatch) {
    const meta = BEST_OF_META[bestOfMatch[1] || '']
    if (!meta) return
    const pageUrl = `${SITE_URL}/best-of${bestOfMatch[1] ? `/${bestOfMatch[1]}` : ''}`
    return generateStaticOGResponse({ ...meta, pageUrl })
  }

  // Handle /artist/:appleMusicId routes (Apple Music IDs are numeric strings)
  const artistRouteMatch = pathname.match(/^\/artist\/(\d+)$/)
  if (artistRouteMatch) {
    return handleArtistPage(artistRouteMatch[1])
  }

  // Handle profile slug routes
  const slug = pathname.slice(1) // Remove leading slash

  // Skip static files and known routes
  const skipPaths = ['artists', 'releases', 'events', 'admin', 'login', 'register', 'settings', 'api', '_next', 'assets', 'favicon', 'og-image', 'best-of', 'about', 'contact', 'privacy', 'terms', 'fan', 'profile', 'pending', 'robots', 'sitemap']
  // Match whole path segments only: profile slugs are bare lowercase words, so a
  // prefix test would swallow real artists like 'fancy' (fan) or 'aboutface' (about).
  if (!slug || skipPaths.some(p => slug === p || slug.startsWith(p + '/')) || slug.includes('.')) {
    return
  }

  return handleProfilePage(slug)
}
