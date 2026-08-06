const express = require('express');
const router = express.Router();
const Segment = require('../models/Segment');
const { requireAdmin } = require('./auth');

// GET /api/admin/stats - Get dashboard statistics
router.get('/stats', requireAdmin, (req, res) => {
  try {
    const stats = Segment.getStats();
    
    res.json({
      success: true,
      stats
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

// GET /api/admin/segments - Get all segments with pagination
router.get('/segments', requireAdmin, (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;
    const category = req.query.category;

    let segments;
    if (category) {
      const db = require('../database');
      const stmt = db.prepare('SELECT * FROM segments WHERE category = ? ORDER BY createdAt DESC LIMIT ? OFFSET ?');
      segments = stmt.all(category, limit, offset);
    } else {
      segments = Segment.findAll(limit, offset);
    }

    const db = require('../database');
    const total = db.prepare('SELECT COUNT(*) as count FROM segments').get();

    res.json({
      success: true,
      segments,
      pagination: {
        total: total.count,
        limit,
        offset,
        hasMore: offset + segments.length < total.count
      }
    });
  } catch (error) {
    console.error('Error fetching segments:', error);
    res.status(500).json({ error: 'Failed to fetch segments' });
  }
});

// DELETE /api/admin/segments/:id - Delete a segment
router.delete('/segments/:id', requireAdmin, (req, res) => {
  try {
    const { id } = req.params;
    const segment = Segment.getById(id);

    if (!segment) {
      return res.status(404).json({ error: 'Segment not found' });
    }

    Segment.delete(id);

    res.json({
      success: true,
      message: 'Segment deleted successfully',
      segment
    });
  } catch (error) {
    console.error('Error deleting segment:', error);
    res.status(500).json({ error: 'Failed to delete segment' });
  }
});

module.exports = router;
