const express = require('express');
const router = express.Router();
const leadService = require('../services/leadService');

/**
 * GET /api/keywords - Get all keywords
 */
router.get('/', (req, res) => {
  try {
    const db = require('../models/database');
    const keywords = db.prepare('SELECT * FROM keywords ORDER BY created_at DESC').all();
    res.json({ success: true, data: keywords });
  } catch (error) {
    console.error('Error fetching keywords:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/keywords - Add a new keyword
 */
router.post('/', (req, res) => {
  try {
    const { keyword } = req.body;

    if (!keyword || keyword.trim() === '') {
      return res.status(400).json({ success: false, error: 'Keyword is required' });
    }

    const added = leadService.addKeyword(keyword.trim());

    if (added) {
      res.json({ success: true, message: 'Keyword added successfully' });
    } else {
      res.status(500).json({ success: false, error: 'Failed to add keyword' });
    }
  } catch (error) {
    console.error('Error adding keyword:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/keywords/:keyword - Remove a keyword
 */
router.delete('/:keyword', (req, res) => {
  try {
    const { keyword } = req.params;
    const removed = leadService.removeKeyword(keyword);

    if (removed) {
      res.json({ success: true, message: 'Keyword removed successfully' });
    } else {
      res.status(500).json({ success: false, error: 'Failed to remove keyword' });
    }
  } catch (error) {
    console.error('Error removing keyword:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PUT /api/keywords/:id/toggle - Toggle keyword active status
 */
router.put('/:id/toggle', (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;
    const db = require('../models/database');

    db.prepare('UPDATE keywords SET is_active = ? WHERE id = ?').run(isActive ? 1 : 0, id);
    res.json({ success: true, message: 'Keyword status updated' });
  } catch (error) {
    console.error('Error updating keyword:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
