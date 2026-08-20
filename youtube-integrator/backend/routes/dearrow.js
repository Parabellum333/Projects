const express = require('express');
const AIService = require('../services/AIService');
const YouTubeService = require('../services/YouTubeService');
const DeArrowTitle = require('../models/DeArrowTitle');

const router = express.Router();

const aiService = new AIService(process.env.OPENAI_API_KEY);
const youtubeService = new YouTubeService(process.env.YOUTUBE_API_KEY);

const requireAuth = (req, res, next) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
};

// Generate DeArrow title for a video
router.post('/generate', requireAuth, async (req, res) => {
  try {
    const { videoId } = req.body;

    if (!videoId) {
      return res.status(400).json({ error: 'Video ID required' });
    }

    // Get video details
    const videoData = await youtubeService.getVideoDetails(videoId);
    
    if (!videoData) {
      return res.status(404).json({ error: 'Video not found' });
    }

    const originalTitle = videoData.snippet.title;
    const description = videoData.snippet.description;

    // Check if we already have a community title
    let existingTitle = DeArrowTitle.findByVideoId(videoId);
    
    if (existingTitle && existingTitle.is_selected) {
      return res.json({
        videoId,
        originalTitle,
        communityTitle: existingTitle.community_title,
        isCommunityGenerated: true,
        cached: true
      });
    }

    // Generate AI title
    const generatedTitle = await aiService.generateDeArrowTitle(originalTitle, description);

    res.json({
      videoId,
      originalTitle,
      generatedTitle,
      isCommunityGenerated: false,
      cached: false
    });
  } catch (error) {
    console.error('Generate DeArrow title error:', error);
    res.status(500).json({ error: 'Failed to generate title' });
  }
});

// Submit community title
router.post('/submit', requireAuth, async (req, res) => {
  try {
    const { videoId, originalTitle, communityTitle } = req.body;

    if (!videoId || !communityTitle) {
      return res.status(400).json({ error: 'Video ID and community title required' });
    }

    // Save to database
    DeArrowTitle.create({
      video_id: videoId,
      original_title: originalTitle,
      community_title: communityTitle,
      votes: 0,
      is_selected: 0
    });

    res.json({
      success: true,
      message: 'Community title submitted successfully',
      videoId,
      communityTitle
    });
  } catch (error) {
    console.error('Submit title error:', error);
    res.status(500).json({ error: 'Failed to submit title' });
  }
});

// Vote on a community title
router.post('/vote', requireAuth, async (req, res) => {
  try {
    const { titleId, voteType } = req.body;

    if (!titleId || voteType === undefined) {
      return res.status(400).json({ error: 'Title ID and vote type required' });
    }

    // Update votes
    DeArrowTitle.updateVotes(titleId, voteType === 1 ? 1 : -1);

    res.json({
      success: true,
      message: 'Vote recorded'
    });
  } catch (error) {
    console.error('Vote error:', error);
    res.status(500).json({ error: 'Failed to record vote' });
  }
});

// Get best title for a video
router.get('/:videoId', async (req, res) => {
  try {
    const { videoId } = req.params;
    
    const titles = DeArrowTitle.findByVideoId(videoId);
    
    if (titles.length === 0) {
      return res.status(404).json({ error: 'No community titles found' });
    }

    // Get the one with most votes or selected
    const bestTitle = titles.sort((a, b) => b.votes - a.votes)[0];

    res.json({
      videoId,
      originalTitle: bestTitle.original_title,
      communityTitle: bestTitle.community_title,
      votes: bestTitle.votes,
      isSelected: bestTitle.is_selected
    });
  } catch (error) {
    console.error('Get title error:', error);
    res.status(500).json({ error: 'Failed to get title' });
  }
});

module.exports = router;
