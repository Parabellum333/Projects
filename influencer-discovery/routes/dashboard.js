const express = require('express');
const router = express.Router();
const Influencer = require('../models/Influencer');
const Search = require('../models/Search');
const OutreachMessage = require('../models/OutreachMessage');
const FitScore = require('../models/FitScore');

// Dashboard home
router.get('/', async (req, res) => {
  try {
    // Get statistics
    const totalInfluencers = Influencer.findAll().length;
    const youtubeCount = Influencer.findAll({ platform: 'youtube' }).length;
    const tiktokCount = Influencer.findAll({ platform: 'tiktok' }).length;
    const totalOutreach = OutreachMessage.findAll(100).length;
    const recentSearches = Search.findAll(10);
    const bestFitScores = FitScore.findAll(5);

    res.render('dashboard', {
      title: 'Dashboard',
      stats: {
        totalInfluencers,
        youtubeCount,
        tiktokCount,
        totalOutreach,
        recentSearchesCount: recentSearches.length
      },
      recentSearches,
      bestFitScores
    });
  } catch (error) {
    console.error('Error loading dashboard:', error);
    res.render('dashboard', {
      title: 'Dashboard',
      stats: {
        totalInfluencers: 0,
        youtubeCount: 0,
        tiktokCount: 0,
        totalOutreach: 0,
        recentSearchesCount: 0
      },
      recentSearches: [],
      bestFitScores: [],
      error: 'Failed to load dashboard'
    });
  }
});

// Search history
router.get('/searches', async (req, res) => {
  try {
    const searches = Search.findAll(50);
    res.render('dashboard/searches', {
      title: 'Search History',
      searches
    });
  } catch (error) {
    console.error('Error loading search history:', error);
    res.render('dashboard/searches', {
      title: 'Search History',
      searches: [],
      error: 'Failed to load search history'
    });
  }
});

module.exports = router;
