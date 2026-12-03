const express = require('express');
const crypto = require('crypto');
const prisma = require('../services/db');
const appleMusic = require('../services/applemusic');
const events = require('../services/events');
const { normalizeUsername, ensureFanUsername } = require('../services/username');

const router = express.Router();

// Get a fan's public profile by username (no auth required).
// Lives under /fan/ so fan handles can never collide with artist slugs.
router.get('/fan/:username', async (req, res) => {
  try {
    const username = normalizeUsername(req.params.username);

    const user = await prisma.user.findUnique({
      where: { username },
      select: {
        id: true,
        name: true,
        username: true,
        bio: true,
        avatar: true,
        role: true,
        status: true,
        region: true,
        city: true,
        instagramUrl: true,
        twitterUrl: true,
        youtubeUrl: true,
        tiktokUrl: true,
        websiteUrl: true,
        createdAt: true,
      },
    });

    if (!user || user.role !== 'USER' || user.status !== 'APPROVED') {
      return res.status(404).json({ error: 'Profile not found' });
    }

    const [likes, follows] = await Promise.all([
      prisma.like.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        take: 500,
        select: {
          id: true,
          trackId: true,
          trackName: true,
          artistName: true,
          albumImage: true,
          trackUrl: true,
          createdAt: true,
        },
      }),
      prisma.follow.findMany({
        where: { followerId: user.id },
        orderBy: { createdAt: 'desc' },
        take: 100,
        select: { artistId: true },
      }),
    ]);

    const artistNames = [...new Set(likes.map((l) => l.artistName).filter(Boolean))];
    const [followedArtists, likedArtists] = await Promise.all([
      follows.length
        ? prisma.user.findMany({
            where: { id: { in: follows.map((f) => f.artistId) }, status: 'APPROVED' },
            select: { id: true, artistName: true, profileSlug: true, avatar: true, genres: true },
          })
        : [],
      artistNames.length
        ? prisma.user.findMany({
            where: { artistName: { in: artistNames }, status: 'APPROVED', profileSlug: { not: null } },
            select: { artistName: true, profileSlug: true },
          })
        : [],
    ]);

    // Keep most-recently-followed first
    const artistById = new Map(followedArtists.map((a) => [a.id, a]));
    const following = follows.map((f) => artistById.get(f.artistId)).filter(Boolean);

    // Let liked songs link back to the artist's TampaMixtape page
    const slugByArtist = new Map(likedArtists.map((a) => [a.artistName, a.profileSlug]));
    const likedTracks = likes.map((l) => ({ ...l, artistSlug: slugByArtist.get(l.artistName) || null }));

    const { id, role, status, ...profile } = user;
    res.json({ profile, likedTracks, following });
  } catch (error) {
    console.error('Get fan profile error:', error);
    res.status(500).json({ error: 'Failed to get profile' });
  }
});

// Get public profile by slug (no auth required)
router.get('/:slug', async (req, res) => {
  try {
    const { slug } = req.params;

    const user = await prisma.user.findUnique({
      where: { profileSlug: slug },
      select: {
        id: true,
        email: true,
        password: true,
        name: true,
        username: true,
        artistName: true,
        profileSlug: true,
        bio: true,
        avatar: true,
        role: true,
        status: true,
        appleMusicId: true,
        appleMusicUrl: true,
        appleMusicCache: true,
        appleMusicCachedAt: true,
        demandScore: true,
        demandScoreTier: true,
        region: true,
        genres: true,
        instagramUrl: true,
        twitterUrl: true,
        youtubeUrl: true,
        tiktokUrl: true,
        websiteUrl: true,
        createdAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    // Only return approved profiles (or artists)
    if (user.status !== 'APPROVED') {
      return res.status(404).json({ error: 'Profile not found' });
    }

    // Fan accounts never render the artist layout — send them to /fan/<username>
    if (user.role === 'USER') {
      const fanUsername = await ensureFanUsername(user);
      if (!fanUsername) {
        return res.status(404).json({ error: 'Profile not found' });
      }
      return res.json({ redirectTo: `/fan/${fanUsername}` });
    }

    // Derive verified/claimed status, then strip sensitive fields before responding.
    // A profile counts as claimed once it has a real password AND the email is no
    // longer the placeholder used for admin-managed (unclaimed) profiles.
    const isClaimed =
      !!user.password &&
      !user.email.endsWith('@managed.tampamixtape.local');
    delete user.email;
    delete user.password;
    delete user.name;
    delete user.username;
    user.isClaimed = isClaimed;

    // Total platform likes across all of this artist's tracks
    user.totalLikes = user.artistName
      ? await prisma.like.count({ where: { artistName: user.artistName } })
      : 0;

    // Use cached enriched data if available, otherwise fetch live (lightweight)
    let artistData = user.appleMusicCache || null;
    if (!artistData && user.appleMusicId) {
      try {
        artistData = await appleMusic.getFullArtistData(user.appleMusicId);
      } catch (err) {
        console.error('Failed to fetch Apple Music data:', err.message);
      }
    }

    // Patch stale cached data that may be missing totalTracks fields
    if (artistData) {
      // Ensure top-level totalTracks exists
      if (artistData.totalTracks == null && artistData.discography) {
        const allReleases = [
          ...(artistData.discography.albums || []),
          ...(artistData.discography.singles || []),
        ];
        artistData.totalTracks = allReleases.reduce(
          (sum, r) => sum + (r.totalTracks || r.trackCount || 0), 0
        );
      }
      // Ensure each release has totalTracks
      const patchReleases = (releases) => {
        if (!Array.isArray(releases)) return;
        for (const r of releases) {
          if (r.totalTracks == null && r.trackCount != null) {
            r.totalTracks = r.trackCount;
          }
        }
      };
      patchReleases(artistData.latestReleases);
      patchReleases(artistData.discography?.albums);
      patchReleases(artistData.discography?.singles);

      // Split future-dated drops out of latestReleases (works on stale caches
      // that were enriched before the upcoming-releases split was added)
      const todayStr = new Date().toISOString().slice(0, 10);
      const isFuture = (r) => r?.releaseDate && r.releaseDate > todayStr;
      const baseReleases = Array.isArray(artistData.latestReleases) ? artistData.latestReleases : [];
      const cachedUpcoming = Array.isArray(artistData.upcomingReleases) ? artistData.upcomingReleases : [];
      const futureFromLatest = baseReleases.filter(isFuture);
      const seen = new Set();
      const dedupedUpcoming = [...cachedUpcoming, ...futureFromLatest]
        .filter((r) => {
          if (!r || seen.has(r.id)) return false;
          seen.add(r.id);
          return isFuture(r);
        })
        .sort((a, b) => a.releaseDate.localeCompare(b.releaseDate));
      artistData.latestReleases = baseReleases.filter((r) => !isFuture(r));
      artistData.upcomingReleases = dedupedUpcoming;
    }

    // Fetch events in parallel (always live — events change frequently)
    const artistName = user.artistName;
    let eventsData = [];
    try {
      if (artistName) {
        eventsData = await events.getArtistEvents(artistName);
      }
    } catch (err) {
      console.error('Failed to fetch events:', err.message);
    }

    // Strip cache fields from profile response
    const { appleMusicCache, appleMusicCachedAt, ...profile } = user;

    res.json({
      profile,
      artistData,
      events: eventsData,
    });

    // Fire-and-forget: track profile view (don't block response)
    if (user.role === 'ARTIST') {
      const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip;
      const hashedIp = crypto.createHash('sha256').update(ip).digest('hex').slice(0, 16);
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

      // Deduplicate: 1 view per IP per artist per hour
      prisma.profileView.findFirst({
        where: { artistId: user.id, viewerIp: hashedIp, createdAt: { gte: oneHourAgo } },
      }).then(existing => {
        if (!existing) {
          return prisma.profileView.create({
            data: { artistId: user.id, viewerIp: hashedIp },
          });
        }
      }).catch(() => {}); // Silent fail — view tracking is non-critical
    }
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Failed to get profile' });
  }
});

module.exports = router;
