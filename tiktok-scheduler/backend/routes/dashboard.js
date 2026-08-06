const express = require('express');
const router = express.Router();
const postService = require('../services/postService');
const tiktokService = require('../services/tiktokService');

// Authentication middleware
const isAuthenticated = (req, res, next) => {
  if (req.isAuthenticated()) {
    return next();
  }
  res.redirect('/');
};

// Dashboard page
router.get('/', isAuthenticated, async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get KPIs
    const today = new Date().toISOString().split('T')[0];
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    
    const analytics = postService.getUserAnalytics(userId, thirtyDaysAgo, today);
    const dailyAnalytics = postService.getDailyAnalytics(userId, 7);
    const posts = postService.getAllPosts(userId);
    
    // Get user stats from TikTok
    let userStats = null;
    try {
      userStats = await tiktokService.getUserStats(userId);
    } catch (error) {
      console.error('Error fetching user stats:', error.message);
    }
    
    res.render('pages/dashboard', {
      title: 'Dashboard',
      user: req.user,
      analytics,
      dailyAnalytics: dailyAnalytics.reverse(),
      posts,
      userStats,
      totalPosts: posts.length,
      scheduledPosts: posts.filter(p => p.status === 'scheduled').length,
      publishedPosts: posts.filter(p => p.status === 'published').length
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.render('pages/dashboard', {
      title: 'Dashboard',
      user: req.user,
      analytics: null,
      dailyAnalytics: [],
      posts: [],
      userStats: null,
      totalPosts: 0,
      scheduledPosts: 0,
      publishedPosts: 0,
      error: 'Eroare la încărcarea datelor dashboard'
    });
  }
});

// Get analytics data for charts
router.get('/api/analytics', isAuthenticated, (req, res) => {
  try {
    const userId = req.user.id;
    const days = req.query.days || 30;
    
    const dailyAnalytics = postService.getDailyAnalytics(userId, days);
    res.json({ success: true, data: dailyAnalytics.reverse() });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
