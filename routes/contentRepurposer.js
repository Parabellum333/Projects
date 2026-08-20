const express = require('express');
const router = express.Router();
const db = require('../config/database');
const openAIService = require('../services/OpenAIService');

// Get content repurposer page
router.get('/', (req, res) => {
  res.render('pages/content-repurposer', { title: 'Content Repurposer' });
});

// Generate repurposed content
router.post('/generate', async (req, res) => {
  try {
    const { content, targetType } = req.body;
    
    if (!content || !targetType) {
      return res.status(400).json({ success: false, error: 'Content and target type are required' });
    }

    const result = await openAIService.repurposeContent(content, targetType);
    
    // Save to database
    db.run(
      'INSERT INTO projects (user_id, title, content_type, original_content, generated_content, status) VALUES (?, ?, ?, ?, ?, ?)',
      [1, 'Repurposed Content', targetType, content, result, 'completed'],
      function(err) {
        if (err) console.error('Database error:', err);
      }
    );

    res.json({ success: true, result });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get saved projects
router.get('/projects', (req, res) => {
  db.all('SELECT * FROM projects ORDER BY created_at DESC', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
    res.json({ success: true, projects: rows });
  });
});

module.exports = router;
