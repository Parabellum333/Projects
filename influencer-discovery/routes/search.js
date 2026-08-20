const express = require('express');
const router = express.Router();
const YouTubeService = require('../services/YouTubeService');
const TikTokService = require('../services/TikTokService');
const Influencer = require('../models/Influencer');
const Search = require('../models/Search');

const youtubeService = new YouTubeService();
const tiktokService = new TikTokService();

// Search influencers page
router.get('/', async (req, res) => {
  try {
    const niches = Influencer.getUniqueNiches();
    const countries = Influencer.getCountries();
    
    res.render('search', {
      title: 'Search Influencers',
      niches,
      countries,
      results: [],
      filters: {}
    });
  } catch (error) {
    console.error('Error loading search page:', error);
    res.render('search', {
      title: 'Search Influencers',
      niches: [],
      countries: [],
      results: [],
      filters: {},
      error: 'Failed to load search page'
    });
  }
});

// Perform search
router.post('/search', async (req, res) => {
  try {
    const { query, platform, niche, country, minFollowers, maxFollowers } = req.body;
    
    let results = [];
    const filters = { niche, country, minFollowers, maxFollowers };

    // Search external APIs
    if (query) {
      if (platform === 'youtube' || platform === 'all') {
        const youtubeResults = await youtubeService.searchChannels(query, 10);
        results = [...results, ...youtubeResults];
      }

      if (platform === 'tiktok' || platform === 'all') {
        const tiktokResults = await tiktokService.searchUsers(query, 10);
        results = [...results, ...tiktokResults];
      }

      // Apply filters and save new influencers
      results = results.filter(influencer => {
        if (niche && influencer.niche !== niche) return false;
        if (country && influencer.country !== country) return false;
        if (minFollowers && influencer.followers < parseInt(minFollowers)) return false;
        if (maxFollowers && influencer.followers > parseInt(maxFollowers)) return false;
        return true;
      });

      // Save influencers to database (avoid duplicates)
      results.forEach(influencerData => {
        const existing = Influencer.findByUsername(influencerData.platform, influencerData.username);
        if (!existing) {
          Influencer.create(influencerData);
        }
      });
    }

    // Also get from database with filters
    const dbResults = Influencer.findAll(filters);
    
    // Combine and deduplicate
    const allResults = [...results, ...dbResults];
    const uniqueResults = allResults.filter((v, i, a) => 
      a.findIndex(t => t.platform === v.platform && t.username === v.username) === i
    );

    // Log search
    Search.create({
      query,
      platform,
      filters: JSON.stringify(filters),
      results_count: uniqueResults.length
    });

    const niches = Influencer.getUniqueNiches();
    const countries = Influencer.getCountries();

    res.render('search', {
      title: 'Search Results',
      niches,
      countries,
      results: uniqueResults,
      filters: { query, platform, ...filters }
    });
  } catch (error) {
    console.error('Search error:', error);
    res.render('search', {
      title: 'Search Influencers',
      niches: [],
      countries: [],
      results: [],
      filters: req.body,
      error: error.message
    });
  }
});

module.exports = router;
