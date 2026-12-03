const prisma = require('./db');

// Fan usernames live at /fan/<username>: lowercase letters, numbers, underscores.
const USERNAME_REGEX = /^[a-z0-9_]{3,30}$/;

const normalizeUsername = (value) => String(value || '').trim().toLowerCase();

const isValidUsername = (value) => USERNAME_REGEX.test(value);

// Turn a display name / email prefix into a username-safe base string.
const slugifyUsername = (value) => {
  const base = String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 24);
  return base.length >= 3 ? base : `fan${base}`;
};

// Find a free username starting from `seed`, appending a counter on collision.
async function generateUniqueUsername(seed) {
  const base = slugifyUsername(seed);
  let candidate = base;
  let counter = 1;
  while (await prisma.user.findUnique({ where: { username: candidate }, select: { id: true } })) {
    counter += 1;
    candidate = `${base}${counter}`;
  }
  return candidate;
}

// Fans who signed up before usernames existed get one assigned on first sight.
// Returns the username (existing or newly assigned), or null for non-fans.
async function ensureFanUsername(user) {
  if (!user || user.role !== 'USER') return user?.username || null;
  if (user.username) return user.username;

  const seed = user.name || user.email?.split('@')[0] || 'fan';
  for (let attempt = 0; attempt < 3; attempt++) {
    const username = await generateUniqueUsername(seed);
    try {
      await prisma.user.update({ where: { id: user.id }, data: { username } });
      return username;
    } catch (err) {
      // P2002 = another request claimed this username first; try the next one
      if (err.code !== 'P2002') throw err;
    }
  }
  return null;
}

// Give every existing fan a username so their /fan/<username> page exists
// even if they haven't logged in since usernames were introduced.
async function backfillFanUsernames() {
  const fans = await prisma.user.findMany({
    where: { role: 'USER', username: null },
    select: { id: true, role: true, username: true, name: true, email: true },
  });
  for (const fan of fans) {
    await ensureFanUsername(fan);
  }
  return fans.length;
}

module.exports = {
  backfillFanUsernames,
  normalizeUsername,
  isValidUsername,
  generateUniqueUsername,
  ensureFanUsername,
};
