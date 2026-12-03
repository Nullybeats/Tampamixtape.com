const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../services/db');
const emailService = require('../services/email');
const {
  normalizeUsername,
  isValidUsername,
  generateUniqueUsername,
  ensureFanUsername,
} = require('../services/username');

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_EXPIRES_IN = '7d';

// Input validation helpers
const isValidUrl = (urlString) => {
  if (!urlString) return true; // Optional fields
  try {
    const url = new URL(urlString);
    return ['http:', 'https:'].includes(url.protocol);
  } catch {
    return false;
  }
};

const isValidAppleMusicId = (id) => {
  if (!id) return true; // Optional field
  // Apple Music IDs are numeric strings
  return typeof id === 'string' && /^\d+$/.test(id);
};

const sanitizeString = (str, maxLength = 500) => {
  if (!str) return str;
  return String(str).trim().slice(0, maxLength);
};

// Register
router.post('/register', async (req, res) => {
  try {
    const {
      email,
      password,
      name,
      artistName,
      appleMusicId,
      appleMusicUrl,
      avatar,
      accountType,
      city,
      region,
      bio,
      instagramUrl,
      twitterUrl,
      youtubeUrl,
      tiktokUrl,
      websiteUrl,
    } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Validate accountType
    const validAccountTypes = ['fan', 'artist'];
    const resolvedAccountType = validAccountTypes.includes(accountType) ? accountType : 'fan';

    // Artists must provide an artist name
    if (resolvedAccountType === 'artist' && !artistName) {
      return res.status(400).json({ error: 'Artist name is required for artist accounts' });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    // Validate Apple Music fields if provided
    if (appleMusicId && !isValidAppleMusicId(appleMusicId)) {
      return res.status(400).json({ error: 'Invalid Apple Music ID format' });
    }

    if (appleMusicUrl && !isValidUrl(appleMusicUrl)) {
      return res.status(400).json({ error: 'Invalid Apple Music URL format' });
    }

    if (avatar && !isValidUrl(avatar)) {
      return res.status(400).json({ error: 'Invalid avatar URL format' });
    }

    // Validate optional social links from artist applications
    const socialFields = { instagramUrl, twitterUrl, youtubeUrl, tiktokUrl, websiteUrl };
    for (const [key, value] of Object.entries(socialFields)) {
      if (value && !isValidUrl(value)) {
        return res.status(400).json({ error: `Invalid ${key} format. Must start with http:// or https://` });
      }
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    // Sanitize inputs
    const sanitizedName = sanitizeString(name, 100);
    const sanitizedArtistName = sanitizeString(artistName, 100);
    const sanitizedBio = sanitizeString(bio, 1000);
    const sanitizedCity = sanitizeString(city, 100);
    const profileSlug = sanitizedArtistName
      ? sanitizedArtistName.toLowerCase().replace(/[^a-z0-9]/g, '')
      : null;

    // Fans get a unique handle for their public page at /fan/<username>
    const username = resolvedAccountType === 'fan'
      ? await generateUniqueUsername(sanitizedName || email.split('@')[0])
      : null;

    // Fan: role USER, approved immediately. Artist: role ARTIST, pending review.
    const role = resolvedAccountType === 'artist' ? 'ARTIST' : 'USER';
    const status = resolvedAccountType === 'artist' ? 'PENDING' : 'APPROVED';

    // Capture submitter IP for duplicate-application detection (matches profile.js pattern)
    const signupIp = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || null;

    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase().trim(),
        password: hashedPassword,
        name: sanitizedName,
        artistName: sanitizedArtistName,
        profileSlug,
        ...(username && { username }),
        role,
        status,
        accountType: resolvedAccountType,
        signupIp,
        ...(sanitizedCity && { city: sanitizedCity }),
        ...(region && { region }),
        ...(sanitizedBio && { bio: sanitizedBio }),
        ...(instagramUrl && { instagramUrl }),
        ...(twitterUrl && { twitterUrl }),
        ...(youtubeUrl && { youtubeUrl }),
        ...(tiktokUrl && { tiktokUrl }),
        ...(websiteUrl && { websiteUrl }),
        // Include Apple Music data if provided during signup (already validated)
        ...(appleMusicId && { appleMusicId }),
        ...(appleMusicUrl && { appleMusicUrl }),
        ...(avatar && { avatar }),
      },
    });

    const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN,
    });

    // Welcome email (fire-and-forget — never blocks or fails signup)
    const welcome = user.role === 'ARTIST'
      ? emailService.sendArtistWelcomeEmail({ email: user.email, artistName: user.artistName })
      : emailService.sendFanWelcomeEmail({ email: user.email, name: user.name, username: user.username });
    welcome.catch(err => console.error('Welcome email failed:', err.message));

    res.status(201).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        artistName: user.artistName,
        profileSlug: user.profileSlug,
        username: user.username,
        role: user.role,
        status: user.status,
        avatar: user.avatar,
        bio: user.bio,
        appleMusicId: user.appleMusicId,
        appleMusicUrl: user.appleMusicUrl,
      },
    });
  } catch (error) {
    console.error('Registration error');
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Login (works for both regular users and admins)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // First check if it's the super admin from env vars
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (email === adminEmail && password === adminPassword) {
      // Check if admin exists in DB, create if not
      let admin = await prisma.user.findUnique({ where: { email: adminEmail } });

      if (!admin) {
        const hashedPassword = await bcrypt.hash(adminPassword, 10);
        admin = await prisma.user.create({
          data: {
            email: adminEmail,
            password: hashedPassword,
            name: 'Admin',
            role: 'ADMIN',
            status: 'APPROVED',
          },
        });
      }

      const token = jwt.sign({ userId: admin.id, role: 'ADMIN' }, JWT_SECRET, {
        expiresIn: JWT_EXPIRES_IN,
      });

      return res.json({
        token,
        user: {
          id: admin.id,
          email: admin.email,
          name: admin.name,
          role: 'ADMIN',
          status: 'APPROVED',
        },
      });
    }

    // Otherwise check database for regular users
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN,
    });

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        artistName: user.artistName,
        profileSlug: user.profileSlug,
        username: await ensureFanUsername(user),
        role: user.role,
        status: user.status,
        avatar: user.avatar,
        bio: user.bio,
        appleMusicId: user.appleMusicId,
        appleMusicUrl: user.appleMusicUrl,
      },
    });
  } catch (error) {
    console.error('Login error');
    res.status(500).json({ error: 'Login failed' });
  }
});

// Admin login (uses env var for initial admin)
router.post('/admin-login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;

    // Check if it's the super admin from env
    if (email === adminEmail && password === adminPassword) {
      // Check if admin exists in DB, create if not
      let admin = await prisma.user.findUnique({ where: { email: adminEmail } });

      if (!admin) {
        const hashedPassword = await bcrypt.hash(adminPassword, 10);
        admin = await prisma.user.create({
          data: {
            email: adminEmail,
            password: hashedPassword,
            name: 'Admin',
            role: 'ADMIN',
            status: 'APPROVED',
          },
        });
      }

      const token = jwt.sign({ userId: admin.id, role: 'ADMIN' }, JWT_SECRET, {
        expiresIn: JWT_EXPIRES_IN,
      });

      return res.json({
        token,
        user: {
          id: admin.id,
          email: admin.email,
          name: admin.name,
          role: 'ADMIN',
          status: 'APPROVED',
        },
      });
    }

    // Otherwise check database for admin users
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || user.role !== 'ADMIN') {
      return res.status(401).json({ error: 'Invalid admin credentials' });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid admin credentials' });
    }

    const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN,
    });

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        status: user.status,
      },
    });
  } catch (error) {
    console.error('Admin login error');
    res.status(500).json({ error: 'Admin login failed' });
  }
});

// Get current user (requires auth)
router.get('/me', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        name: true,
        artistName: true,
        profileSlug: true,
        username: true,
        bio: true,
        avatar: true,
        role: true,
        status: true,
        region: true,
        genres: true,
        genresLocked: true,
        appleMusicId: true,
        appleMusicUrl: true,
        instagramUrl: true,
        twitterUrl: true,
        youtubeUrl: true,
        tiktokUrl: true,
        websiteUrl: true,
        emailNotifications: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Backfill a handle for fans who signed up before usernames existed
    if (user.role === 'USER' && !user.username) {
      user.username = await ensureFanUsername(user);
    }

    res.json({ user });
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token' });
    }
    console.error('Get user error');
    res.status(500).json({ error: 'Failed to get user' });
  }
});

// Update current user's profile (requires auth)
router.patch('/me', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);

    const { emailNotifications, name, username, artistName, bio, genres, region, avatar, instagramUrl, twitterUrl, youtubeUrl, tiktokUrl, websiteUrl } = req.body;

    // Validate region if provided
    const validRegions = ['Tampa Bay', 'St. Pete'];
    if (region && !validRegions.includes(region)) {
      return res.status(400).json({ error: 'Invalid region. Must be "Tampa Bay" or "St. Pete"' });
    }

    // Validate avatar if provided (must be a data URI or URL)
    if (avatar !== undefined && avatar !== null && avatar !== '') {
      const isDataUri = avatar.startsWith('data:image/');
      const isUrl = avatar.startsWith('http://') || avatar.startsWith('https://');
      if (!isDataUri && !isUrl) {
        return res.status(400).json({ error: 'Invalid avatar format' });
      }
      // Limit base64 avatars to ~2MB
      if (isDataUri && avatar.length > 2 * 1024 * 1024) {
        return res.status(400).json({ error: 'Avatar image is too large. Max 1.5MB.' });
      }
    }

    // Social links are rendered as public hrefs, so only http(s) URLs are allowed
    const socialLinks = { instagramUrl, twitterUrl, youtubeUrl, tiktokUrl, websiteUrl };
    for (const [key, value] of Object.entries(socialLinks)) {
      if (value && !isValidUrl(value)) {
        return res.status(400).json({ error: `Invalid ${key}. Links must start with http:// or https://` });
      }
    }

    // Build update data - only include fields that were provided
    const updateData = {};

    // Fan handle (/fan/<username>) — fans only, must be unique
    if (username !== undefined) {
      if (decoded.role !== 'USER') {
        return res.status(400).json({ error: 'Only fan accounts have a username' });
      }
      const normalized = normalizeUsername(username);
      if (!isValidUsername(normalized)) {
        return res.status(400).json({ error: 'Username must be 3-30 characters: letters, numbers, and underscores only' });
      }
      const taken = await prisma.user.findUnique({ where: { username: normalized }, select: { id: true } });
      if (taken && taken.id !== decoded.userId) {
        return res.status(409).json({ error: 'That username is already taken' });
      }
      updateData.username = normalized;
    }
    if (name !== undefined) {
      const cleanName = sanitizeString(name, 100);
      if (!cleanName) {
        return res.status(400).json({ error: 'Name cannot be empty' });
      }
      updateData.name = cleanName;
    }
    if (avatar !== undefined) updateData.avatar = avatar || null;
    if (artistName !== undefined) updateData.artistName = artistName;
    if (typeof emailNotifications === 'boolean') updateData.emailNotifications = emailNotifications;
    if (bio !== undefined) updateData.bio = sanitizeString(bio, 1000);
    if (genres !== undefined) {
      updateData.genres = genres;
      // Lock genres when manually edited by user to prevent auto-sync overwrites
      updateData.genresLocked = true;
    }
    if (region !== undefined) updateData.region = region;
    if (instagramUrl !== undefined) updateData.instagramUrl = instagramUrl || null;
    if (twitterUrl !== undefined) updateData.twitterUrl = twitterUrl || null;
    if (youtubeUrl !== undefined) updateData.youtubeUrl = youtubeUrl || null;
    if (tiktokUrl !== undefined) updateData.tiktokUrl = tiktokUrl || null;
    if (websiteUrl !== undefined) updateData.websiteUrl = websiteUrl || null;

    const user = await prisma.user.update({
      where: { id: decoded.userId },
      data: updateData,
      select: {
        id: true,
        email: true,
        name: true,
        artistName: true,
        profileSlug: true,
        username: true,
        bio: true,
        avatar: true,
        role: true,
        status: true,
        region: true,
        genres: true,
        genresLocked: true,
        appleMusicId: true,
        appleMusicUrl: true,
        instagramUrl: true,
        twitterUrl: true,
        youtubeUrl: true,
        tiktokUrl: true,
        websiteUrl: true,
        emailNotifications: true,
      },
    });

    res.json({ user, message: 'Profile updated successfully' });
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token' });
    }
    if (error.code === 'P2002') {
      return res.status(409).json({ error: 'That username is already taken' });
    }
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

module.exports = router;
