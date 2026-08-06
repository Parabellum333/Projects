const express = require('express');
const router = express.Router();
const db = require('../config/database');
const openAIService = require('../services/OpenAIService');

router.get('/', (req, res) => {
  res.render('pages/resume-builder', { title: 'Resume & Cover Letter Builder' });
});

router.post('/build', async (req, res) => {
  try {
    const { userData, jobDescription } = req.body;
    
    if (!userData) {
      return res.status(400).json({ success: false, error: 'User data is required' });
    }

    const result = await openAIService.buildResume(userData, jobDescription || '');
    
    // Parse CV and cover letter from result
    const cvMatch = result.match(/(?:resume|cv|curriculum)[\s\S]*?(?=cover letter|$)/i);
    const coverLetterMatch = result.match(/cover letter[\s\S]*$/i);
    
    const cv = cvMatch ? cvMatch[0] : result;
    const coverLetter = coverLetterMatch ? coverLetterMatch[0] : '';

    db.run(
      'INSERT INTO resumes (user_id, job_title, experience, skills, education, cv_content, cover_letter) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [1, 'Applied Position', userData, '', '', cv, coverLetter],
      function(err) {
        if (err) console.error('Database error:', err);
      }
    );

    res.json({ success: true, cv, coverLetter });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
