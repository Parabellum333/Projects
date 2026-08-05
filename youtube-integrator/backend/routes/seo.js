const express = require('express');
const YouTubeService = require('../services/YouTubeService');
const AIService = require('../services/AIService');
const Video = require('../models/Video');

const router = express.Router();

// Initialize services
const youtubeService = new YouTubeService(process.env.YOUTUBE_API_KEY);
const aiService = new AIService(process.env.OPENAI_API_KEY);

// Middleware to check authentication
const requireAuth = (req, res, next) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
};

// Analyze video for SEO
router.post('/analyze', requireAuth, async (req, res) => {
  try {
    const { videoId } = req.body;

    if (!videoId) {
      return res.status(400).json({ error: 'Video ID required' });
    }

    // Get video details from YouTube
    const videoData = await youtubeService.getVideoDetails(videoId);
    
    if (!videoData) {
      return res.status(404).json({ error: 'Video not found' });
    }

    // Extract relevant data
    const snippet = videoData.snippet;
    const stats = videoData.statistics;
    const tags = snippet.tags || [];

    // Get SEO optimization from AI
    const seoAnalysis = await aiService.optimizeVideoSEO({
      title: snippet.title,
      description: snippet.description,
      tags: tags,
      niche: snippet.categoryId
    });

    // Save to database
    Video.createOrUpdate({
      video_id: videoId,
      title: snippet.title,
      description: snippet.description,
      tags: tags,
      channel_id: snippet.channelId,
      channel_title: snippet.channelTitle,
      view_count: parseInt(stats.viewCount || 0),
      like_count: parseInt(stats.likeCount || 0),
      comment_count: parseInt(stats.commentCount || 0),
      seo_score: seoAnalysis.seoScore
    });

    res.json({
      videoId,
      title: snippet.title,
      statistics: stats,
      currentTags: tags,
      seoAnalysis
    });
  } catch (error) {
    console.error('SEO analysis error:', error);
    res.status(500).json({ error: 'Failed to analyze video' });
  }
});

// Get competitor analysis
router.get('/competitors/:channelId', requireAuth, async (req, res) => {
  try {
    const { channelId } = req.params;

    const channelData = await youtubeService.getChannelDetails(channelId);
    
    if (!channelData) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    const stats = channelData.statistics;
    const analysis = await aiService.analyzeCompetitors({
      subscribers: parseInt(stats.subscriberCount || 0),
      avgViews: parseInt(stats.viewCount || 0) / 100,
      uploadFrequency: 'weekly'
    }, 'General');

    res.json({
      channelId,
      channelTitle: channelData.snippet.title,
      statistics: stats,
      analysis
    });
  } catch (error) {
    console.error('Competitor analysis error:', error);
    res.status(500).json({ error: 'Failed to analyze competitors' });
  }
});

// Get suggested tags
router.post('/suggest-tags', requireAuth, async (req, res) => {
  try {
    const { title, description, niche } = req.body;

    const seoAnalysis = await aiService.optimizeVideoSEO({
      title,
      description,
      tags: [],
      niche
    });

    res.json({
      suggestedTags: seoAnalysis.suggestedTags,
      seoScore: seoAnalysis.seoScore
    });
  } catch (error) {
    console.error('Tag suggestion error:', error);
    res.status(500).json({ error: 'Failed to suggest tags' });
  }
});

// Get recent analyses
router.get('/recent', requireAuth, (req, res) => {
  try {
    const videos = Video.getRecentAnalyses(20);
    res.json({ videos });
  } catch (error) {
    console.error('Get recent analyses error:', error);
    res.status(500).json({ error: 'Failed to get recent analyses' });
  }
});

module.exports = router;
