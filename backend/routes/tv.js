const express = require('express');
const prisma = require('../services/db');
const cache = require('../services/cache');

const router = express.Router();

const CACHE_KEY = 'tv:channels';
const CACHE_TTL_SECONDS = 300;
const PREMIERE_CACHE_KEY = 'tv:premiere';
const PREMIERE_TTL_SECONDS = 20;

/** Shape the lineup the way the TV app consumes it (and the shape of tv/src/data/channels.json). */
function toLineup(channels) {
  return {
    channels: channels
      .filter((c) => c.videos.length > 0)
      .map((c) => ({
        number: c.number,
        name: c.name,
        description: c.description || '',
        videos: c.videos.map((v) => ({
          youtubeId: v.youtubeId,
          title: v.title,
          durationSeconds: v.durationSeconds,
        })),
      })),
  };
}

// GET /api/tv/channels - public lineup of active channels
router.get('/channels', async (req, res) => {
  try {
    const cached = cache.get(CACHE_KEY);
    if (cached) {
      res.set('Cache-Control', `public, max-age=${CACHE_TTL_SECONDS}`);
      return res.json(cached);
    }

    const channels = await prisma.tvChannel.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { number: 'asc' }],
      include: { videos: { where: { isHidden: false }, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] } },
    });

    const lineup = toLineup(channels);
    cache.set(CACHE_KEY, lineup, CACHE_TTL_SECONDS);
    res.set('Cache-Control', `public, max-age=${CACHE_TTL_SECONDS}`);
    res.json(lineup);
  } catch (error) {
    console.error('Get TV channels error:', error);
    res.status(500).json({ error: 'Failed to load TV channels' });
  }
});

/** Public shape of the premiere, or null when none is scheduled/airing. */
function toPremiere(p, now = Date.now()) {
  if (!p || !p.isActive) return null;
  const startsAt = new Date(p.startsAt).getTime();
  const endsAt = startsAt + p.durationSeconds * 1000;
  // Announce up to 24h ahead; keep returning it for 2 minutes after it ends so sets release cleanly.
  if (now < startsAt - 24 * 3600 * 1000 || now > endsAt + 120 * 1000) return null;
  return {
    youtubeId: p.youtubeId,
    title: p.title,
    artistName: p.artistName || null,
    durationSeconds: p.durationSeconds,
    startsAt: new Date(startsAt).toISOString(),
    endsAt: new Date(endsAt).toISOString(),
  };
}

// GET /api/tv/premiere - the scheduled or airing premiere (sets poll this)
router.get('/premiere', async (req, res) => {
  try {
    let row = cache.get(PREMIERE_CACHE_KEY);
    if (row === undefined) {
      row = (await prisma.tvPremiere.findUnique({ where: { id: 'current' } })) || null;
      cache.set(PREMIERE_CACHE_KEY, row, PREMIERE_TTL_SECONDS);
    }
    res.set('Cache-Control', `public, max-age=${PREMIERE_TTL_SECONDS}`);
    res.json({ premiere: toPremiere(row), serverTime: new Date().toISOString() });
  } catch (error) {
    console.error('Get TV premiere error:', error);
    res.status(500).json({ error: 'Failed to load premiere' });
  }
});

module.exports = router;
module.exports.CACHE_KEY = CACHE_KEY;
module.exports.PREMIERE_CACHE_KEY = PREMIERE_CACHE_KEY;
module.exports.toPremiere = toPremiere;
