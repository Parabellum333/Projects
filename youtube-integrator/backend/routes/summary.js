const express = require('express');
const YouTubeService = require('../services/YouTubeService');
const AIService = require('../services/AIService');
const Summary = require('../models/Summary');

const router = express.Router();

const youtubeService = new YouTubeService(process.env.YOUTUBE_API_KEY);
const aiService = new AIService(process.env.OPENAI_API_KEY);

const requireAuth = (req, res, next) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
};

// Generate summary for a video
router.post('/summarize', requireAuth, async (req, res) => {
  try {
    const { videoId } = req.body;

    if (!videoId) {
      return res.status(400).json({ error: 'Video ID required' });
    }

    // Check if summary already exists
    let summary = Summary.findByVideoId(videoId);
    
    if (summary) {
      return res.json({
        videoId,
        summary: JSON.parse(summary.summary_text),
        keyPoints: JSON.parse(summary.key_points),
        cached: true
      });
    }

    // Get video details
    const videoData = await youtubeService.getVideoDetails(videoId);
    
    if (!videoData) {
      return res.status(404).json({ error: 'Video not found' });
    }

    // Get captions
    const captions = await youtubeService.getCaptions(videoId);
    
    if (!captions || captions.length === 0) {
      return res.status(400).json({ 
        error: 'No captions available for this video',
        fallback: 'This video does not have captions. Summary cannot be generated.'
      });
    }

    // Generate AI summary
    const aiSummary = await aiService.generateVideoSummary(
      captions,
      videoData.snippet.title
    );

    // Save to database
    Summary.create({
      video_id: videoId,
      summary_text: JSON.stringify(aiSummary.summary),
      key_points: JSON.stringify(aiSummary.keyPoints)
    });

    res.json({
      videoId,
      title: videoData.snippet.title,
      summary: aiSummary.summary,
      keyPoints: aiSummary.keyPoints,
      duration: captions[captions.length - 1]?.endTime,
      cached: false
    });
  } catch (error) {
    console.error('Summary generation error:', error);
    res.status(500).json({ error: 'Failed to generate summary' });
  }
});

// Get summary by video ID
router.get('/:videoId', requireAuth, async (req, res) => {
  try {
    const { videoId } = req.params;
    
    const summary = Summary.findByVideoId(videoId);
    
    if (!summary) {
      return res.status(404).json({ error: 'Summary not found' });
    }

    res.json({
      videoId,
      summary: JSON.parse(summary.summary_text),
      keyPoints: JSON.parse(summary.key_points),
      generatedAt: summary.generated_at
    });
  } catch (error) {
    console.error('Get summary error:', error);
    res.status(500).json({ error: 'Failed to get summary' });
  }
});

module.exports = router;
