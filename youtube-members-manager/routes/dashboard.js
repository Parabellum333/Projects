const express = require('express');
const router = express.Router();
const YouTubeService = require('../services/youtubeService');
const MemberService = require('../services/memberService');

// Middleware to check authentication
const isAuthenticated = (req, res, next) => {
  if (req.isAuthenticated() && req.session.youtubeAccessToken) {
    return next();
  }
  res.redirect('/auth/google');
};

// Dashboard route
router.get('/', isAuthenticated, async (req, res) => {
  try {
    const youtubeService = new YouTubeService(req.session.youtubeAccessToken);
    
    // Get total members
    const totalMembers = await MemberService.getTotalMembers();
    
    // Get growth stats
    const weeklyGrowth = await MemberService.getGrowthStats('week');
    const monthlyGrowth = await MemberService.getGrowthStats('month');
    
    // Get top members
    const topMembers = await MemberService.getTopMembers(5);
    
    // Get channel stats
    let channelStats = null;
    try {
      channelStats = await youtubeService.getChannelStats();
    } catch (error) {
      console.error('Could not fetch channel stats:', error.message);
    }
    
    res.render('dashboard', {
      user: req.user,
      totalMembers,
      weeklyGrowth,
      monthlyGrowth,
      topMembers,
      channelStats
    });
  } catch (error) {
    console.error('Dashboard error:', error.message);
    res.render('dashboard', {
      user: req.user,
      error: 'Error loading dashboard data',
      totalMembers: 0,
      weeklyGrowth: { count: 0 },
      monthlyGrowth: { count: 0 },
      topMembers: [],
      channelStats: null
    });
  }
});

// Sync members from YouTube
router.post('/sync-members', isAuthenticated, async (req, res) => {
  try {
    const youtubeService = new YouTubeService(req.session.youtubeAccessToken);
    const membersData = await youtubeService.getChannelMembers();
    
    // Process and store members
    if (membersData.items) {
      for (const item of membersData.items) {
        await MemberService.addMember({
          id: item.id,
          channel_id: item.snippet.channelId,
          name: item.snippet.displayName,
          joined_at: item.snippet.joinedAt,
          tier: item.snippet.memberLevel,
          duration_months: 0 // Calculate based on joined_at
        });
      }
    }
    
    res.json({ success: true, message: 'Members synced successfully' });
  } catch (error) {
    console.error('Sync error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
