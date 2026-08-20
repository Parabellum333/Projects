const express = require('express');
const router = express.Router();
const db = require('../config/database');
const openAIService = require('../services/OpenAIService');

const EMAIL_CATEGORIES = ['inquiry', 'complaint', 'sales', 'support', 'general'];
const PRIORITIES = ['low', 'medium', 'high', 'urgent'];

router.get('/', (req, res) => {
  res.render('pages/email-manager', { 
    title: 'Email Inbox Manager',
    categories: EMAIL_CATEGORIES,
    priorities: PRIORITIES
  });
});

router.post('/classify', async (req, res) => {
  try {
    const { subject, content } = req.body;
    
    if (!content) {
      return res.status(400).json({ success: false, error: 'Email content is required' });
    }

    // Use AI to classify email and generate response
    const classificationPrompt = `Classify this email into one of these categories: inquiry, complaint, sales, support, general. Also assign priority: low, medium, high, urgent.

Subject: ${subject || 'No subject'}
Content: ${content}

Respond with JSON format: {"category": "...", "priority": "..."}`;

    const classificationResult = await openAIService.generateContent(classificationPrompt, 500);
    
    // Parse category and priority from result
    let category = 'general';
    let priority = 'medium';
    
    try {
      const jsonMatch = classificationResult.match(/\{[^}]+\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        category = parsed.category || 'general';
        priority = parsed.priority || 'medium';
      }
    } catch (e) {
      // Fallback to text parsing
      for (const cat of EMAIL_CATEGORIES) {
        if (classificationResult.toLowerCase().includes(cat)) {
          category = cat;
          break;
        }
      }
      for (const prio of PRIORITIES) {
        if (classificationResult.toLowerCase().includes(prio)) {
          priority = prio;
          break;
        }
      }
    }

    // Generate response
    const response = await openAIService.generateEmailResponse(content, category);

    db.run(
      'INSERT INTO emails (user_id, email_address, subject, category, priority, original_content, generated_response, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [1, '', subject || '', category, priority, content, response, 'processed'],
      function(err) {
        if (err) console.error('Database error:', err);
      }
    );

    res.json({ success: true, category, priority, response });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/emails', (req, res) => {
  db.all('SELECT * FROM emails ORDER BY created_at DESC LIMIT 50', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
    res.json({ success: true, emails: rows });
  });
});

module.exports = router;
