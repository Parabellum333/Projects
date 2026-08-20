const express = require('express');
const router = express.Router();
const db = require('../config/database');
const openAIService = require('../services/OpenAIService');

router.get('/', (req, res) => {
  res.render('pages/lead-gen', { title: 'Lead Generation Agent' });
});

router.post('/analyze', async (req, res) => {
  try {
    const { profileData } = req.body;
    
    if (!profileData) {
      return res.status(400).json({ success: false, error: 'Profile data is required' });
    }

    const analysis = await openAIService.analyzeLead(profileData);
    
    // Parse the analysis to extract lead score
    const scoreMatch = analysis.match(/Lead score[:\s]*(\d+)/i);
    const score = scoreMatch ? parseInt(scoreMatch[1]) : 50;

    db.run(
      'INSERT INTO leads (user_id, name, company, position, source, contact_info, score, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [1, 'New Lead', 'Company', 'Position', 'manual', '', score, analysis],
      function(err) {
        if (err) console.error('Database error:', err);
      }
    );

    res.json({ success: true, analysis, score });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/leads', (req, res) => {
  db.all('SELECT * FROM leads ORDER BY created_at DESC', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
    res.json({ success: true, leads: rows });
  });
});

module.exports = router;
