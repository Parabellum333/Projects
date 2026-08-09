const express = require('express');
const router = express.Router();
const db = require('../database/db');
const linkedinService = require('../services/linkedinService');
const twitterService = require('../services/twitterService');

// LinkedIn search page
router.get('/linkedin', (req, res) => {
  res.render('scanners/linkedin', {
    query: '',
    results: [],
    error: null,
  });
});

// LinkedIn search action
router.post('/linkedin', async (req, res) => {
  try {
    const { query, limit } = req.body;
    
    if (!query) {
      return res.render('scanners/linkedin', {
        query: '',
        results: [],
        error: 'Please enter a search query',
      });
    }
    
    const searchLimit = parseInt(limit) || 10;
    const result = await linkedinService.searchProfiles(query, searchLimit);
    
    // Record scan
    db.addScan({
      source: 'linkedin',
      query: query,
      results_count: result.count || 0,
      status: result.success ? 'completed' : 'failed',
    }, (err) => {
      if (err) console.error('Error recording scan:', err);
    });
    
    if (result.success) {
      res.render('scanners/linkedin', {
        query: query,
        results: result.profiles,
        error: null,
      });
    } else {
      res.render('scanners/linkedin', {
        query: query,
        results: [],
        error: result.error || 'Failed to search LinkedIn',
      });
    }
  } catch (error) {
    console.error('Error in LinkedIn search:', error);
    res.render('scanners/linkedin', {
      query: req.body.query || '',
      results: [],
      error: 'An unexpected error occurred',
    });
  }
});

// Twitter/X search page
router.get('/twitter', (req, res) => {
  res.render('scanners/twitter', {
    query: '',
    results: [],
    error: null,
  });
});

// Twitter/X search action
router.post('/twitter', async (req, res) => {
  try {
    const { query, limit } = req.body;
    
    if (!query) {
      return res.render('scanners/twitter', {
        query: '',
        results: [],
        error: 'Please enter a search query',
      });
    }
    
    const searchLimit = parseInt(limit) || 10;
    const result = await twitterService.searchTweets(query, searchLimit);
    
    // Record scan
    db.addScan({
      source: 'twitter',
      query: query,
      results_count: result.count || 0,
      status: result.success ? 'completed' : 'failed',
    }, (err) => {
      if (err) console.error('Error recording scan:', err);
    });
    
    if (result.success) {
      res.render('scanners/twitter', {
        query: query,
        results: result.tweets,
        error: null,
      });
    } else {
      res.render('scanners/twitter', {
        query: query,
        results: [],
        error: result.error || 'Failed to search Twitter',
      });
    }
  } catch (error) {
    console.error('Error in Twitter search:', error);
    res.render('scanners/twitter', {
      query: req.body.query || '',
      results: [],
      error: 'An unexpected error occurred',
    });
  }
});

module.exports = router;
