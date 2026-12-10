const jwt = require('jsonwebtoken');
const prisma = require('./db');
const emailService = require('./email');

const JWT_SECRET = process.env.JWT_SECRET || 'tampa-mixtape-secret-key-change-in-production';
const API_PUBLIC_URL = (
  process.env.API_PUBLIC_URL ||
  process.env.RENDER_EXTERNAL_URL ||
  'https://tampamixtape-com.onrender.com'
).replace(/\/$/, '');

const NOTIFY_WINDOW_DAYS = 14; // Releases older than this are never announced
const EMAIL_DELAY_MS = 600; // Stay under Resend's 2 requests/second limit

let running = false;

const dateString = (date) => date.toISOString().slice(0, 10);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function createUnsubscribeToken(userId) {
  return jwt.sign({ userId, purpose: 'unsubscribe-releases' }, JWT_SECRET);
}

function verifyUnsubscribeToken(token) {
  const decoded = jwt.verify(token, JWT_SECRET);
  if (decoded.purpose !== 'unsubscribe-releases') throw new Error('Invalid token');
  return decoded.userId;
}

// Artists a user cares about: ones they follow plus ones whose tracks they've liked
async function getInterestedArtistIds(userId) {
  const [follows, likes] = await Promise.all([
    prisma.follow.findMany({ where: { followerId: userId }, select: { artistId: true } }),
    prisma.like.findMany({ where: { userId }, select: { artistName: true }, distinct: ['artistName'] }),
  ]);
  const ids = new Set(follows.map((f) => f.artistId));
  const likedNames = likes.map((l) => l.artistName).filter(Boolean);
  if (likedNames.length > 0) {
    const likedArtists = await prisma.user.findMany({
      where: { artistName: { in: likedNames }, role: 'ARTIST' },
      select: { id: true },
    });
    likedArtists.forEach((a) => ids.add(a.id));
  }
  ids.delete(userId);
  return [...ids];
}

// Users to notify about one release: followers of the artist + anyone who liked one of their tracks
async function getRecipientIds(release) {
  const [follows, likes] = await Promise.all([
    prisma.follow.findMany({ where: { artistId: release.artistId }, select: { followerId: true } }),
    release.artistName
      ? prisma.like.findMany({
          where: { artistName: release.artistName },
          select: { userId: true },
          distinct: ['userId'],
        })
      : [],
  ]);
  const ids = new Set([...follows.map((f) => f.followerId), ...likes.map((l) => l.userId)]);
  ids.delete(release.artistId);
  return [...ids];
}

/**
 * Announce releases that have gone live and haven't been announced yet.
 * Creates in-app notifications and sends each fan one digest email per run.
 * Safe to call often: each release is announced exactly once.
 */
async function notifyNewReleases() {
  if (running) return { skipped: true };
  running = true;

  try {
    const today = dateString(new Date());

    // First run ever: treat everything already released as old news so the
    // launch doesn't blast fans about releases that predate this feature.
    const settings = await prisma.settings.findUnique({ where: { id: 'app_settings' } });
    if (!settings?.releaseNotifyBaselineAt) {
      const { count } = await prisma.release.updateMany({
        where: { notifiedAt: null, OR: [{ releaseDate: { lte: today } }, { releaseDate: null }] },
        data: { notifiedAt: new Date() },
      });
      await prisma.settings.upsert({
        where: { id: 'app_settings' },
        create: { id: 'app_settings', releaseNotifyBaselineAt: new Date() },
        update: { releaseNotifyBaselineAt: new Date() },
      });
      console.log(`[Notifier] Baseline set — ${count} existing releases marked as already announced`);
      return { baseline: true, releases: 0, notifications: 0, emails: 0 };
    }

    const cutoff = dateString(new Date(Date.now() - NOTIFY_WINDOW_DAYS * 86400000));
    const releases = await prisma.release.findMany({
      where: { notifiedAt: null, releaseDate: { lte: today, gte: cutoff } },
      orderBy: { releaseDate: 'desc' },
    });

    // Anything that slipped past the window (e.g. a new artist's back catalogue) is closed out silently
    await prisma.release.updateMany({
      where: { notifiedAt: null, OR: [{ releaseDate: { lt: cutoff } }, { releaseDate: null }] },
      data: { notifiedAt: new Date() },
    });

    if (releases.length === 0) return { releases: 0, notifications: 0, emails: 0 };

    const artists = await prisma.user.findMany({
      where: { id: { in: [...new Set(releases.map((r) => r.artistId))] } },
      select: { id: true, artistName: true, profileSlug: true },
    });
    const artistById = new Map(artists.map((a) => [a.id, a]));

    const releasesByUser = new Map();
    let notifications = 0;

    for (const release of releases) {
      const artist = artistById.get(release.artistId);
      const item = {
        releaseId: release.id,
        artistId: release.artistId,
        artistName: artist?.artistName || release.artistName,
        artistSlug: artist?.profileSlug || release.artistSlug || null,
        title: release.name,
        releaseType: release.type,
        image: release.image,
        url: release.appleMusicUrl,
      };

      const recipientIds = await getRecipientIds(release);
      if (recipientIds.length > 0) {
        const result = await prisma.notification.createMany({
          data: recipientIds.map((userId) => ({ userId, type: 'release', ...item })),
          skipDuplicates: true,
        });
        notifications += result.count;
        for (const userId of recipientIds) {
          if (!releasesByUser.has(userId)) releasesByUser.set(userId, []);
          releasesByUser.get(userId).push(item);
        }
      }

      await prisma.release.update({ where: { id: release.id }, data: { notifiedAt: new Date() } });
    }

    // One digest email per fan covering everything announced in this run
    let emails = 0;
    if (releasesByUser.size > 0 && emailService.isConfigured()) {
      const users = await prisma.user.findMany({
        where: { id: { in: [...releasesByUser.keys()] }, emailNotifications: true },
        select: { id: true, email: true, name: true, artistName: true },
      });
      for (const user of users) {
        if (!user.email || user.email.endsWith('@managed.tampamixtape.local')) continue;
        const result = await emailService.sendNewReleasesEmail({
          email: user.email,
          name: user.name || user.artistName,
          releases: releasesByUser.get(user.id),
          unsubscribeUrl: `${API_PUBLIC_URL}/api/notifications/unsubscribe?token=${createUnsubscribeToken(user.id)}`,
        });
        if (result.success) emails++;
        await sleep(EMAIL_DELAY_MS);
      }
    }

    console.log(`[Notifier] ${releases.length} new release(s): ${notifications} notification(s), ${emails} email(s)`);
    return { releases: releases.length, notifications, emails };
  } finally {
    running = false;
  }
}

module.exports = {
  notifyNewReleases,
  getInterestedArtistIds,
  verifyUnsubscribeToken,
};
