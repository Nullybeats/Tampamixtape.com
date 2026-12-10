const express = require('express');
const prisma = require('../services/db');
const appleMusic = require('../services/applemusic');
const cache = require('../services/cache');

const router = express.Router();

// Search for artists (in database and optionally Apple Music)
router.get('/search', async (req, res) => {
  try {
    const { q, includeAppleMusic = 'true' } = req.query;

    if (!q) {
      return res.status(400).json({ error: 'Search query is required' });
    }

    // Search in database first
    const dbArtists = await prisma.user.findMany({
      where: {
        status: 'APPROVED',
        role: 'ARTIST',
        artistName: {
          contains: q,
          mode: 'insensitive',
        },
      },
      take: 10,
      select: {
        id: true,
        artistName: true,
        profileSlug: true,
        avatar: true,
        appleMusicId: true,
        genres: true,
        region: true,
        popularity: true,
        followers: true,
      },
    });

    // If requested, also search Apple Music
    let appleMusicArtists = [];
    if (includeAppleMusic === 'true' && dbArtists.length < 5) {
      try {
        appleMusicArtists = await appleMusic.searchArtist(q);
      } catch (err) {
        console.error('Apple Music search failed:', err.message);
      }
    }

    // Combine database and Apple Music results
    const combinedResults = [
      ...dbArtists,
      ...appleMusicArtists.map(a => ({
        id: a.id,
        artistName: a.name,
        appleMusicId: a.id,
        avatar: a.artwork,
        genres: a.genres?.join(', ') || '',
        isAppleMusicResult: true,
      })),
    ];

    res.json({
      artists: dbArtists,
      appleMusicArtists,
      results: combinedResults,
      total: combinedResults.length,
    });
  } catch (error) {
    console.error('Artist search error:', error.message);
    res.status(500).json({ error: 'Failed to search artists' });
  }
});

// Get full Apple Music artist data by Apple Music ID
router.get('/apple-music/:appleMusicId/full', async (req, res) => {
  try {
    const { appleMusicId } = req.params;

    if (!appleMusicId) {
      return res.status(400).json({ error: 'Apple Music ID is required' });
    }

    // Validate Apple Music ID format (numeric string)
    if (!/^\d+$/.test(appleMusicId)) {
      return res.status(400).json({ error: 'Invalid Apple Music ID format' });
    }

    // Get full artist data from Apple Music
    const artistData = await appleMusic.getFullArtistData(appleMusicId);

    if (!artistData) {
      return res.status(404).json({ error: 'Artist not found on Apple Music' });
    }

    res.json(artistData);
  } catch (error) {
    console.error('Get Apple Music artist error:', error.message);
    if (error.response?.status === 404) {
      return res.status(404).json({ error: 'Artist not found on Apple Music' });
    }
    res.status(500).json({ error: 'Failed to fetch artist data from Apple Music' });
  }
});

// Get Hot 100 - Top artists ranked by popularity
router.get('/hot100', async (req, res) => {
  try {
    const { limit = 100 } = req.query;
    const cacheKey = `hot100:${limit}`;
    const cached = cache.get(cacheKey);
    if (cached) {
      res.set('Cache-Control', 'public, max-age=60, s-maxage=300');
      return res.json(cached);
    }

    // Get all approved artists ranked by Demand Score
    const artists = await prisma.user.findMany({
      where: {
        status: 'APPROVED',
        role: 'ARTIST',
        appleMusicId: { not: null },
      },
      orderBy: [
        { demandScore: 'desc' },
        { followers: 'desc' },
      ],
      take: parseInt(limit),
      select: {
        id: true,
        artistName: true,
        profileSlug: true,
        avatar: true,
        appleMusicId: true,
        appleMusicUrl: true,
        demandScore: true,
        demandScoreTier: true,
        popularity: true,
        followers: true,
        genres: true,
        region: true,
      },
    });

    // Add rank to each artist
    const rankedArtists = artists.map((artist, index) => ({
      ...artist,
      rank: index + 1,
    }));

    const result = {
      artists: rankedArtists,
      total: rankedArtists.length,
      updatedAt: new Date().toISOString(),
    };

    cache.set(cacheKey, result);
    res.set('Cache-Control', 'public, max-age=60, s-maxage=300');
    res.json(result);
  } catch (error) {
    console.error('Get Hot 100 error:', error);
    res.status(500).json({ error: 'Failed to get Hot 100' });
  }
});

// Refresh all artist data — triggers a full metadata sync from Apple Music
router.post('/hot100/refresh', async (req, res) => {
  try {
    const { isSyncInProgress, runSync } = require('../services/scheduler');

    if (isSyncInProgress()) {
      return res.status(409).json({ error: 'Sync already in progress. Please wait.' });
    }

    // Trigger metadata-inclusive sync in background
    runSync({ forceMetadata: true });

    // Flush cache immediately
    cache.keys().filter(k => k.startsWith('hot100:') || k === 'landing').forEach(k => cache.del(k));

    // Count artists to give feedback
    const total = await prisma.user.count({
      where: { status: 'APPROVED', role: 'ARTIST', appleMusicId: { not: null } },
    });

    res.json({
      message: `Refreshing genres, artwork & releases for ${total} artists from Apple Music. This runs in the background.`,
      updated: total,
      failed: 0,
      total,
    });
  } catch (error) {
    console.error('Refresh artist data error:', error);
    res.status(500).json({ error: 'Failed to refresh artist data', details: error.message });
  }
});

// Batch lookup by profile slug (public). Used by editorial features such as
// /best-of to enrich a static list of selections with live profile data.
// GET /api/artists/by-slugs?slugs=a,b,c  (max 150)
//
// Cached per slug (not per combination) so caller-chosen slug lists can't grow
// the cache without bound. Only real, approved artists are cached; unknown slugs
// are simply absent from the response.
const BY_SLUGS_SELECT = {
  id: true,
  artistName: true,
  profileSlug: true,
  avatar: true,
  appleMusicId: true,
  genres: true,
  region: true,
  demandScoreTier: true,
};

// Keep the payload small: avatars may be multi-megabyte base64 data URIs
// (uploaded via /api/auth), which are far too heavy for a 100-artist badge row.
function slimArtist(artist) {
  const avatar = typeof artist.avatar === 'string' && /^https?:\/\//.test(artist.avatar) ? artist.avatar : null;
  return { ...artist, avatar };
}

router.get('/by-slugs', async (req, res) => {
  try {
    const raw = typeof req.query.slugs === 'string' ? req.query.slugs : '';
    const slugs = [...new Set(raw.split(',').map(s => s.trim().toLowerCase()).filter(s => /^[a-z0-9_-]{1,64}$/.test(s)))].slice(0, 150);

    if (slugs.length === 0) {
      return res.status(400).json({ error: 'slugs query parameter is required' });
    }

    const artists = [];
    const missing = [];
    for (const slug of slugs) {
      const hit = cache.get(`artist:slug:${slug}`);
      if (hit) artists.push(hit);
      else missing.push(slug);
    }

    if (missing.length > 0) {
      const found = await prisma.user.findMany({
        where: { status: 'APPROVED', role: 'ARTIST', profileSlug: { in: missing } },
        select: BY_SLUGS_SELECT,
      });
      for (const artist of found) {
        const slim = slimArtist(artist);
        cache.set(`artist:slug:${artist.profileSlug}`, slim, 600);
        artists.push(slim);
      }
    }

    res.json({ artists, total: artists.length });
  } catch (error) {
    console.error('Get artists by slugs error:', error);
    res.status(500).json({ error: 'Failed to get artists' });
  }
});

// Get all approved artists (public endpoint)
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 24, search, sortBy = 'name', genre, region } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Build where clause
    const where = {
      status: 'APPROVED',
      role: 'ARTIST',
    };

    // Add search filter
    if (search) {
      where.artistName = {
        contains: search,
        mode: 'insensitive',
      };
    }

    // Add genre filter (searches for genre in comma-separated string)
    if (genre && genre !== 'all') {
      where.genres = {
        contains: genre,
        mode: 'insensitive',
      };
    }

    // Add region filter
    if (region && region !== 'all') {
      where.region = region;
    }

    // Build orderBy
    let orderBy = {};
    switch (sortBy) {
      case 'name':
        orderBy = { artistName: 'asc' };
        break;
      case 'name_desc':
        orderBy = { artistName: 'desc' };
        break;
      case 'newest':
        orderBy = { createdAt: 'desc' };
        break;
      case 'oldest':
        orderBy = { createdAt: 'asc' };
        break;
      case 'popular':
        orderBy = [{ demandScore: 'desc' }, { followers: 'desc' }];
        break;
      case 'followers':
        orderBy = { followers: 'desc' };
        break;
      default:
        orderBy = { artistName: 'asc' };
    }

    const [artists, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy,
        select: {
          id: true,
          artistName: true,
          profileSlug: true,
          avatar: true,
          bio: true,
          appleMusicId: true,
          genres: true,
          region: true,
          popularity: true,
          followers: true,
          demandScore: true,
          demandScoreTier: true,
          createdAt: true,
        },
      }),
      prisma.user.count({ where }),
    ]);

    res.json({
      artists,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error('Get artists error:', error);
    res.status(500).json({ error: 'Failed to get artists' });
  }
});

// Get distinct genres in use (for filter dropdowns)
router.get('/genres', async (req, res) => {
  try {
    const cacheKey = 'genres:list';
    const cached = cache.get(cacheKey);
    if (cached) return res.json(cached);

    const artists = await prisma.user.findMany({
      where: {
        status: 'APPROVED',
        role: 'ARTIST',
        genres: { not: null },
      },
      select: { genres: true },
    });

    // Parse comma-separated genres, count occurrences, sort by frequency
    const genreCounts = {};
    for (const artist of artists) {
      if (!artist.genres) continue;
      for (const g of artist.genres.split(',')) {
        const trimmed = g.trim();
        if (trimmed) {
          genreCounts[trimmed] = (genreCounts[trimmed] || 0) + 1;
        }
      }
    }

    const genres = Object.entries(genreCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({ name, count }));

    const result = { genres };
    cache.set(cacheKey, result, 600); // Cache 10 min
    res.json(result);
  } catch (error) {
    console.error('Get genres error:', error);
    res.status(500).json({ error: 'Failed to get genres' });
  }
});

module.exports = router;
