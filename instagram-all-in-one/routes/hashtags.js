const express = require('express');
const router = express.Router();
const { db } = require('../config/database');
const AIService = require('../services/aiService');
const InstagramService = require('../services/instagramService');
const { requireAuth } = require('./dashboard');

// Hashtag groups list
router.get('/', requireAuth, (req, res) => {
  const groups = db.prepare(`
    SELECT * FROM hashtag_groups 
    WHERE user_id = ? 
    ORDER BY created_at DESC
  `).all(req.session.user.id);

  res.render('pages/hashtags/index', {
    title: 'Hashtag Generator',
    groups
  });
});

// Generate hashtags with AI
router.post('/generate', requireAuth, async (req, res) => {
  try {
    const { content, niche, target_audience } = req.body;
    
    if (!content) {
      return res.status(400).json({ success: false, error: 'Content is required' });
    }

    const result = await AIService.generateHashtags(content, niche || 'general', target_audience || 'everyone');
    
    // Save as a group
    if (req.body.save_as_group) {
      db.prepare(`
        INSERT INTO hashtag_groups (user_id, name, hashtags, category)
        VALUES (?, ?, ?, ?)
      `).run(
        req.session.user.id,
        req.body.group_name || 'Generated Hashtags',
        result.all.join(','),
        niche || 'general'
      );
    }

    res.json({ success: true, hashtags: result.all });
  } catch (error) {
    console.error('Error generating hashtags:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create hashtag group
router.post('/groups', requireAuth, (req, res) => {
  try {
    const { name, hashtags, category } = req.body;
    
    db.prepare(`
      INSERT INTO hashtag_groups (user_id, name, hashtags, category)
      VALUES (?, ?, ?, ?)
    `).run(
      req.session.user.id,
      name,
      hashtags,
      category
    );

    req.flash('success', 'Hashtag group created successfully!');
    res.redirect('/hashtags');
  } catch (error) {
    console.error('Error creating hashtag group:', error.message);
    req.flash('error', 'Failed to create hashtag group');
    res.redirect('/hashtags');
  }
});

// Delete hashtag group
router.delete('/groups/:id', requireAuth, (req, res) => {
  try {
    db.prepare('DELETE FROM hashtag_groups WHERE id = ? AND user_id = ?').run(req.params.id, req.session.user.id);
    
    req.flash('success', 'Hashtag group deleted successfully!');
    res.redirect('/hashtags');
  } catch (error) {
    console.error('Error deleting hashtag group:', error.message);
    req.flash('error', 'Failed to delete hashtag group');
    res.redirect('/hashtags');
  }
});

// Get trending hashtags
router.get('/trending', requireAuth, async (req, res) => {
  try {
    const instagramService = new InstagramService(req.session.user.access_token);
    
    // Search for popular hashtags
    const query = req.query.q || 'trending';
    const results = await instagramService.searchHashtags(query, 10);
    
    res.json({ success: true, hashtags: results.data || [] });
  } catch (error) {
    console.error('Error fetching trending hashtags:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
