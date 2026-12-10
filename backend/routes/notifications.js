const express = require('express');
const prisma = require('../services/db');
const { authenticateToken } = require('../middleware/auth');
const { verifyUnsubscribeToken } = require('../services/releaseNotifier');

const router = express.Router();

// Latest notifications for the signed-in user
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const [items, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
      prisma.notification.count({ where: { userId, read: false } }),
    ]);
    res.json({ items, unreadCount });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({ error: 'Failed to get notifications' });
  }
});

// Mark all of the user's notifications as read
router.post('/read', authenticateToken, async (req, res) => {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user.id, read: false },
      data: { read: true },
    });
    res.json({ success: true, unreadCount: 0 });
  } catch (error) {
    console.error('Mark notifications read error:', error);
    res.status(500).json({ error: 'Failed to update notifications' });
  }
});

const unsubscribePage = (heading, body) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex">
  <title>${heading} — Tampa Mixtape</title>
</head>
<body style="margin:0;background:#0a0a0a;color:#fff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
  <div style="max-width:480px;margin:0 auto;padding:96px 24px;text-align:center;">
    <h1 style="font-size:24px;margin:0 0 12px;">${heading}</h1>
    <p style="color:#9ca3af;font-size:15px;line-height:1.6;margin:0 0 28px;">${body}</p>
    <a href="https://tampamixtape.com" style="color:#22c55e;text-decoration:none;font-weight:600;">Back to Tampa Mixtape</a>
  </div>
</body>
</html>`;

// One-click unsubscribe from new-release emails (linked from the email footer)
router.get('/unsubscribe', async (req, res) => {
  try {
    const userId = verifyUnsubscribeToken(String(req.query.token || ''));
    await prisma.user.update({ where: { id: userId }, data: { emailNotifications: false } });
    res.send(unsubscribePage(
      "You're unsubscribed",
      "You won't get new-release emails anymore. You'll still see new releases in your notifications on the site, and you can turn emails back on from your profile."
    ));
  } catch (error) {
    res.status(400).send(unsubscribePage(
      'This link is not valid',
      'We could not unsubscribe you with this link. Log in and turn off new-release emails from your profile instead.'
    ));
  }
});

module.exports = router;
