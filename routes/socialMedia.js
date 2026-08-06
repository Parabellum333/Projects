const express = require('express');
const router = express.Router();
const db = require('../config/database');
const openAIService = require('../services/OpenAIService');

router.get('/', (req, res) => {
  res.render('pages/social-media', { title: 'Social Media Post Generator' });
});

router.post('/generate', async (req, res) => {
  try {
    const { topic, platform } = req.body;
    
    if (!topic || !platform) {
      return res.status(400).json({ success: false, error: 'Topic and platform are required' });
    }

    const content = await openAIService.generateSocialPost(topic, platform);
    
    // Extract hashtags from content
    const hashtagMatch = content.match(/#[\w]+/g);
    const hashtags = hashtagMatch ? hashtagMatch : [];

    db.run(
      'INSERT INTO social_posts (user_id, platform, content, hashtags, status) VALUES (?, ?, ?, ?, ?)',
      [1, platform, content, JSON.stringify(hashtags), 'draft'],
      function(err) {
        if (err) console.error('Database error:', err);
      }
    );

    res.json({ success: true, content, hashtags });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/posts', (req, res) => {
  db.all('SELECT * FROM social_posts ORDER BY created_at DESC', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
    res.json({ success: true, posts: rows });
  });
});

module.exports = router;
