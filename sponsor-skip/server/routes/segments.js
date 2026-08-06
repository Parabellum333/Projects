const express = require('express');
const router = express.Router();
const Segment = require('../models/Segment');

// GET /api/segments/:videoId - Get all segments for a video
router.get('/:videoId', (req, res) => {
  try {
    const { videoId } = req.params;
    
    if (!videoId || videoId.trim() === '') {
      return res.status(400).json({ error: 'Video ID is required' });
    }

    const segments = Segment.findAllByVideoId(videoId);
    
    res.json({
      success: true,
      videoId,
      segments,
      count: segments.length
    });
  } catch (error) {
    console.error('Error fetching segments:', error);
    res.status(500).json({ error: 'Failed to fetch segments' });
  }
});

// POST /api/segments - Submit a new segment
router.post('/', (req, res) => {
  try {
    const { videoId, startTime, endTime, category } = req.body;

    // Validation
    if (!videoId || videoId.trim() === '') {
      return res.status(400).json({ error: 'Video ID is required' });
    }

    if (typeof startTime !== 'number' || typeof endTime !== 'number') {
      return res.status(400).json({ error: 'Start time and end time must be numbers' });
    }

    if (startTime >= endTime) {
      return res.status(400).json({ error: 'Start time must be less than end time' });
    }

    if (startTime < 0) {
      return res.status(400).json({ error: 'Start time cannot be negative' });
    }

    const validCategories = ['sponsor', 'intro', 'outro', 'self-promo'];
    if (!category || !validCategories.includes(category)) {
      return res.status(400).json({ 
        error: `Invalid category. Must be one of: ${validCategories.join(', ')}` 
      });
    }

    // Check for overlapping segments
    const existingSegments = Segment.findAllByVideoId(videoId);
    const hasOverlap = existingSegments.some(segment => {
      return (
        segment.category === category &&
        Math.max(startTime, segment.startTime) < Math.min(endTime, segment.endTime)
      );
    });

    if (hasOverlap) {
      return res.status(409).json({ error: 'Overlapping segment already exists for this category' });
    }

    const newSegment = Segment.create({ videoId, startTime, endTime, category });

    res.status(201).json({
      success: true,
      message: 'Segment submitted successfully',
      segment: newSegment
    });
  } catch (error) {
    console.error('Error creating segment:', error);
    res.status(500).json({ error: 'Failed to create segment' });
  }
});

// DELETE /api/segments/:id - Delete a segment (admin only)
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const segment = Segment.getById(id);

    if (!segment) {
      return res.status(404).json({ error: 'Segment not found' });
    }

    Segment.delete(id);

    res.json({
      success: true,
      message: 'Segment deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting segment:', error);
    res.status(500).json({ error: 'Failed to delete segment' });
  }
});

module.exports = router;
