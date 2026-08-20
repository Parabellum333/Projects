const express = require('express');
const SponsorBlockService = require('../services/SponsorBlockService');
const Sponsor = require('../models/Sponsor');

const router = express.Router();

const sponsorBlockService = new SponsorBlockService(process.env.SPONSORBLOCK_API_URL);

const requireAuth = (req, res, next) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
};

// Get sponsor segments for a video
router.get('/segments/:videoId', async (req, res) => {
  try {
    const { videoId } = req.params;

    // Try to get from database first
    let segments = Sponsor.findByVideoId(videoId);

    if (segments.length === 0) {
      // Fetch from SponsorBlock API
      segments = await sponsorBlockService.getSponsorSegments(videoId);
      
      // Cache in database
      if (segments.length > 0) {
        Sponsor.bulkCreate(videoId, segments);
      }
    }

    res.json({
      videoId,
      segments,
      totalSegments: segments.length,
      totalTimeSkipped: segments.reduce((acc, seg) => acc + (seg.endTime - seg.startTime), 0)
    });
  } catch (error) {
    console.error('Get sponsor segments error:', error);
    res.status(500).json({ error: 'Failed to get sponsor segments' });
  }
});

// Vote on a sponsor segment
router.post('/vote', requireAuth, async (req, res) => {
  try {
    const { uuid, voteType } = req.body;

    if (!uuid || voteType === undefined) {
      return res.status(400).json({ error: 'UUID and vote type required' });
    }

    const result = await sponsorBlockService.voteOnSegment(uuid, voteType);
    
    // Update local database
    Sponsor.updateVotes(uuid, voteType === 1 ? 1 : -1);

    res.json({
      success: true,
      message: 'Vote recorded',
      apiResponse: result
    });
  } catch (error) {
    console.error('Vote error:', error);
    res.status(500).json({ error: 'Failed to record vote' });
  }
});

// Submit a new sponsor segment
router.post('/submit', requireAuth, async (req, res) => {
  try {
    const { videoId, startTime, endTime, category } = req.body;

    if (!videoId || startTime === undefined || endTime === undefined || !category) {
      return res.status(400).json({ error: 'All fields required' });
    }

    const result = await sponsorBlockService.submitSegment(
      videoId,
      startTime,
      endTime,
      category
    );

    // Cache in database
    Sponsor.create({
      video_id: videoId,
      category,
      start_time: startTime,
      end_time: endTime,
      votes: 0,
      locked: 0
    });

    res.json({
      success: true,
      message: 'Segment submitted successfully',
      apiResponse: result
    });
  } catch (error) {
    console.error('Submit segment error:', error);
    res.status(500).json({ error: 'Failed to submit segment' });
  }
});

// Get video stats from SponsorBlock
router.get('/stats/:videoId', async (req, res) => {
  try {
    const { videoId } = req.params;
    
    const stats = await sponsorBlockService.getVideoStats(videoId);
    
    res.json({
      videoId,
      stats: stats || { segmentsFound: 0, totalViews: 0 }
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Failed to get stats' });
  }
});

module.exports = router;
