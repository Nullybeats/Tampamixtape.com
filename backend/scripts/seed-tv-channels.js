/**
 * Seed (or refresh) the Tampa Mixtape TV lineup from tv/src/data/channels.json.
 *
 * Usage: node scripts/seed-tv-channels.js [--replace]
 *   default   : create channels that do not exist yet; add videos missing from existing channels
 *   --replace : wipe every channel's videos and re-insert from the file
 */
require('dotenv').config();
const path = require('path');
const fs = require('fs');
const prisma = require('../services/db');

// Prefer the TV app's lineup when the whole repo is checked out; fall back to the backend's copy
const SOURCES = [
  path.resolve(__dirname, '../../tv/src/data/channels.json'),
  path.resolve(__dirname, '../data/tv-channels.json'),
];
const SOURCE = SOURCES.find((f) => fs.existsSync(f)) || SOURCES[1];

async function seedTvChannels({ replace = false, log = console.log } = {}) {
  const { channels } = JSON.parse(fs.readFileSync(SOURCE, 'utf8'));
  log(`Seeding ${channels.length} channels from ${SOURCE}${replace ? ' (replace mode)' : ''}`);

  for (const c of channels) {
    const channel = await prisma.tvChannel.upsert({
      where: { number: c.number },
      create: { number: c.number, name: c.name, description: c.description || null, sortOrder: c.number },
      update: {},
      include: { videos: true },
    });

    if (replace) {
      await prisma.tvVideo.deleteMany({ where: { channelId: channel.id } });
      channel.videos = [];
    }

    const have = new Set(channel.videos.map((v) => v.youtubeId));
    let sort = channel.videos.reduce((m, v) => Math.max(m, v.sortOrder), -1) + 1;
    let added = 0;
    for (const v of c.videos) {
      if (have.has(v.youtubeId)) continue;
      await prisma.tvVideo.create({
        data: { channelId: channel.id, youtubeId: v.youtubeId, title: v.title, durationSeconds: v.durationSeconds, sortOrder: sort++ },
      });
      added++;
    }
    log(`  CH ${c.number} ${c.name}: ${added} video(s) added`);
  }
}

module.exports = { seedTvChannels };

if (require.main === module) {
  seedTvChannels({ replace: process.argv.includes('--replace') })
    .catch((e) => {
      console.error(e);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}
