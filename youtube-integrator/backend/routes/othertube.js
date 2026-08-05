const express = require('express');
const axios = require('axios');

const router = express.Router();

const requireAuth = (req, res, next) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
};

// Get anonymous recommendations
router.get('/anonymous', requireAuth, async (req, res) => {
  try {
    // Simulate OtherTube-style recommendations
    // In production, this would call the actual OtherTube API
    const mockRecommendations = [
      {
        videoId: 'dQw4w9WgXcQ',
        title: 'Never Gonna Give You Up',
        channelTitle: 'Rick Astley',
        thumbnailUrl: 'https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg',
        reason: 'Trending in your region',
        recommendedBy: 'Anonymous User #4829'
      },
      {
        videoId: '9bZkp7q19f0',
        title: 'Gangnam Style',
        channelTitle: 'officialpsy',
        thumbnailUrl: 'https://img.youtube.com/vi/9bZkp7q19f0/maxresdefault.jpg',
        reason: 'Popular this week',
        recommendedBy: 'Anonymous User #1234'
      },
      {
        videoId: 'kJQP7kiw5Fk',
        title: 'Despacito',
        channelTitle: 'Luis Fonsi',
        thumbnailUrl: 'https://img.youtube.com/vi/kJQP7kiw5Fk/maxresdefault.jpg',
        reason: 'Similar to your watch history',
        recommendedBy: 'Anonymous User #7891'
      }
    ];

    res.json({
      recommendations: mockRecommendations,
      totalRecommendations: mockRecommendations.length,
      refreshable: true
    });
  } catch (error) {
    console.error('Get recommendations error:', error);
    res.status(500).json({ error: 'Failed to get recommendations' });
  }
});

// Submit a recommendation
router.post('/submit', requireAuth, async (req, res) => {
  try {
    const { videoId, reason } = req.body;

    if (!videoId) {
      return res.status(400).json({ error: 'Video ID required' });
    }

    // In production, this would submit to OtherTube API
    // For now, just acknowledge receipt
    
    res.json({
      success: true,
      message: 'Recommendation submitted successfully',
      videoId,
      reason: reason || 'No reason provided'
    });
  } catch (error) {
    console.error('Submit recommendation error:', error);
    res.status(500).json({ error: 'Failed to submit recommendation' });
  }
});

// Get trending recommendations
router.get('/trending', requireAuth, async (req, res) => {
  try {
    // Mock trending recommendations
    const trending = [
      {
        videoId: 'trending1',
        title: 'Top Trending Video 1',
        channelTitle: 'Popular Channel',
        viewCount: 1000000,
        recommendationCount: 523
      },
      {
        videoId: 'trending2',
        title: 'Top Trending Video 2',
        channelTitle: 'Viral Creator',
        viewCount: 850000,
        recommendationCount: 412
      }
    ];

    res.json({
      trending,
      lastUpdated: new Date().toISOString()
    });
  } catch (error) {
    console.error('Get trending error:', error);
    res.status(500).json({ error: 'Failed to get trending' });
  }
});

module.exports = router;
