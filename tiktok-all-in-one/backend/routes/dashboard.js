const express = require('express');
const router = express.Router();
const db = require('../models/database');

// Dashboard home
router.get('/', async (req, res) => {
  try {
    const database = db.getDb();
    
    // Get summary stats
    const stats = {
      products: database.prepare('SELECT COUNT(*) as count FROM products WHERE is_trending = 1').get().count,
      campaigns: database.prepare('SELECT COUNT(*) as count FROM campaigns WHERE user_id = ? AND is_active = 1').get(req.user.id).count,
      scheduledPosts: database.prepare('SELECT COUNT(*) as count FROM scheduled_posts WHERE user_id = ? AND status = "scheduled"').get(req.user.id).count,
      ads: database.prepare('SELECT COUNT(*) as count FROM ads WHERE is_active = 1').get().count,
      trends: database.prepare('SELECT COUNT(*) as count FROM trends WHERE virality_score > 70').get().count,
      automations: database.prepare('SELECT COUNT(*) as count FROM dm_automations WHERE user_id = ? AND is_active = 1').get(req.user.id).count
    };
    
    res.render('dashboard/index', { 
      title: 'Dashboard',
      user: req.user,
      stats
    });
  } catch (error) {
    console.error('Error loading dashboard:', error);
    res.status(500).send('Error loading dashboard');
  }
});

// Shop dashboard
router.get('/shop', async (req, res) => {
  res.render('dashboard/shop', { title: 'TikTok Shop Research', user: req.user });
});

// Bot dashboard
router.get('/bot', async (req, res) => {
  res.render('dashboard/bot', { title: 'Auto Like & Comment Bot', user: req.user });
});

// Video dashboard
router.get('/video', async (req, res) => {
  res.render('dashboard/video', { title: 'Content Repurposer', user: req.user });
});

// Live dashboard
router.get('/live', async (req, res) => {
  res.render('dashboard/live', { title: 'Live Interactive', user: req.user });
});

// Ad Spy dashboard
router.get('/adspy', async (req, res) => {
  res.render('dashboard/adspy', { title: 'Ad Spy', user: req.user });
});

// Scheduler dashboard
router.get('/scheduler', async (req, res) => {
  res.render('dashboard/scheduler', { title: 'Scheduler & Analytics', user: req.user });
});

// DM Automation dashboard
router.get('/dm', async (req, res) => {
  res.render('dashboard/dm', { title: 'Comment-to-DM', user: req.user });
});

// Affiliate dashboard
router.get('/affiliate', async (req, res) => {
  res.render('dashboard/affiliate', { title: 'Affiliate Video Generator', user: req.user });
});

// Trends dashboard
router.get('/trends', async (req, res) => {
  res.render('dashboard/trends', { title: 'Trend Alerts', user: req.user });
});

// Followers dashboard
router.get('/followers', async (req, res) => {
  res.render('dashboard/followers', { title: 'Follower Analytics', user: req.user });
});

module.exports = router;
