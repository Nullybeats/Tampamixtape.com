const crypto = require('crypto');
const prisma = require('./db');

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** Fisher-Yates with a crypto source, so two shuffles never repeat by accident. */
function shuffled(items) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Put a channel's videos in a new random order and stamp the channel.
 * Hidden videos are shuffled too, so unhiding one drops it into a random slot.
 */
async function shuffleChannel(channelId) {
  const videos = await prisma.tvVideo.findMany({ where: { channelId }, select: { id: true } });
  const order = shuffled(videos);
  await prisma.$transaction([
    ...order.map((v, i) => prisma.tvVideo.update({ where: { id: v.id }, data: { sortOrder: i } })),
    prisma.tvChannel.update({ where: { id: channelId }, data: { shuffledAt: new Date() } }),
  ]);
  return order.length;
}

/** Reshuffle every channel with auto shuffle on whose last shuffle is a week old (or never happened). */
async function shuffleDueChannels(now = new Date()) {
  const due = await prisma.tvChannel.findMany({
    where: {
      autoShuffle: true,
      OR: [{ shuffledAt: null }, { shuffledAt: { lt: new Date(now.getTime() - WEEK_MS) } }],
    },
    select: { id: true, number: true },
  });
  for (const ch of due) {
    const count = await shuffleChannel(ch.id);
    console.log(`TV: weekly shuffle of channel ${ch.number} (${count} videos)`);
  }
  return due.length;
}

module.exports = { shuffled, shuffleChannel, shuffleDueChannels, WEEK_MS };
