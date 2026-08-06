const express = require('express');
const router = express.Router();
const DatabaseService = require('../services/database-service');

// Dashboard home
router.get('/', (req, res) => {
  const userId = req.session.userId;
  
  try {
    // Get summary data
    const brands = DatabaseService.getBrandsByUserId(userId);
    const campaigns = DatabaseService.getCampaignsByUserId(userId);
    const influencers = DatabaseService.getInfluencersByUserId(userId);
    const scheduledContent = DatabaseService.getScheduledContentByUserId(userId);
    const budgetAllocations = DatabaseService.getBudgetAllocationsByUserId(userId);
    
    res.render('dashboard/index', {
      title: 'Dashboard',
      user: { email: req.session.userEmail },
      stats: {
        totalBrands: brands.length,
        totalCampaigns: campaigns.length,
        activeCampaigns: campaigns.filter(c => c.status === 'active').length,
        totalInfluencers: influencers.length,
        scheduledPosts: scheduledContent.length,
        totalBudget: budgetAllocations.reduce((sum, b) => sum + b.total_budget, 0)
      },
      recentCampaigns: campaigns.slice(0, 5),
      upcomingPosts: scheduledContent.slice(0, 5)
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.render('dashboard/index', {
      title: 'Dashboard',
      user: { email: req.session.userEmail },
      stats: {},
      recentCampaigns: [],
      upcomingPosts: [],
      error: 'Failed to load dashboard data'
    });
  }
});

module.exports = router;
