const express = require('express');
const router = express.Router();
const { db } = require('../config/database');
const InstagramService = require('../services/instagramService');

// Authentication middleware
function requireAuth(req, res, next) {
  if (!req.session.user || !req.session.user.access_token) {
    req.flash('error', 'Please connect your Instagram account first');
    return res.redirect('/auth/instagram');
  }
  next();
}

// Dashboard home
router.get('/', requireAuth, async (req, res) => {
  try {
    const instagramService = new InstagramService(req.session.user.access_token);
    const profile = await instagramService.getUserProfile(req.session.user.instagram_id);
    
    // Get recent posts
    const media = await instagramService.getUserMedia(req.session.user.instagram_id, 6);
    
    // Get follower count from database snapshots
    const latestSnapshot = db.prepare(`
      SELECT * FROM follower_snapshots 
      WHERE user_id = ? 
      ORDER BY snapshot_date DESC 
      LIMIT 1
    `).get(req.session.user.id);

    // Get pending leads count
    const leadsCount = db.prepare(`
      SELECT COUNT(*) as count FROM leads 
      WHERE user_id = ? AND status = 'new'
    `).get(req.session.user.id).count;

    // Get scheduled posts count
    const scheduledCount = db.prepare(`
      SELECT COUNT(*) as count FROM posts 
      WHERE user_id = ? AND status = 'scheduled'
    `).get(req.session.user.id).count;

    res.render('pages/dashboard', {
      title: 'Dashboard',
      profile,
      media: media?.data || [],
      followers: latestSnapshot?.followers_count || profile.followers_count || 0,
      following: profile.follows_count || 0,
      posts: profile.media_count || 0,
      leadsCount,
      scheduledCount
    });
  } catch (error) {
    console.error('Dashboard error:', error.message);
    res.render('pages/dashboard', {
      title: 'Dashboard',
      profile: req.session.user,
      media: [],
      followers: 0,
      following: 0,
      posts: 0,
      leadsCount: 0,
      scheduledCount: 0,
      error: 'Failed to load Instagram data'
    });
  }
});

module.exports = router;
module.exports.requireAuth = requireAuth;
