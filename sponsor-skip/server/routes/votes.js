const express = require('express');
const router = express.Router();
const Vote = require('../models/Vote');
const Segment = require('../models/Segment');

// POST /api/votes - Submit a vote for a segment
router.post('/', (req, res) => {
  try {
    const { segmentId, userId, voteType } = req.body;

    // Validation
    if (!segmentId) {
      return res.status(400).json({ error: 'Segment ID is required' });
    }

    if (!userId || userId.trim() === '') {
      return res.status(400).json({ error: 'User ID is required' });
    }

    if (!voteType || ![-1, 1].includes(voteType)) {
      return res.status(400).json({ error: 'Vote type must be 1 (upvote) or -1 (downvote)' });
    }

    // Check if segment exists
    const segment = Segment.getById(segmentId);
    if (!segment) {
      return res.status(404).json({ error: 'Segment not found' });
    }

    const result = Vote.create({ segmentId, userId, voteType });

    res.json({
      success: true,
      message: 'Vote recorded successfully',
      ...result
    });
  } catch (error) {
    console.error('Error recording vote:', error);
    res.status(500).json({ error: 'Failed to record vote' });
  }
});

// GET /api/votes/:segmentId - Get vote information for a segment
router.get('/:segmentId', (req, res) => {
  try {
    const { segmentId } = req.params;
    const { userId } = req.query;

    const segment = Segment.getById(segmentId);
    if (!segment) {
      return res.status(404).json({ error: 'Segment not found' });
    }

    const voteInfo = Vote.getSegmentVotes(segmentId);
    
    let userVote = 0;
    if (userId) {
      userVote = Vote.getUserVote(segmentId, userId);
    }

    res.json({
      success: true,
      ...voteInfo,
      userVote
    });
  } catch (error) {
    console.error('Error fetching votes:', error);
    res.status(500).json({ error: 'Failed to fetch votes' });
  }
});

module.exports = router;
