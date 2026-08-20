const express = require('express');
const router = express.Router();
const db = require('../config/database');
const openAIService = require('../services/OpenAIService');

router.get('/', (req, res) => {
  res.render('pages/legal-doc', { title: 'Legal Document Summarizer' });
});

router.post('/summarize', async (req, res) => {
  try {
    const { documentText, documentName, documentType } = req.body;
    
    if (!documentText) {
      return res.status(400).json({ success: false, error: 'Document text is required' });
    }

    const summary = await openAIService.summarizeLegalDocument(documentText);
    
    // Extract key points
    const keyPointsMatch = summary.match(/(?:key terms|important|action items)[\s\S]*$/i);
    const keyPoints = keyPointsMatch ? keyPointsMatch[0] : '';

    db.run(
      'INSERT INTO legal_documents (user_id, document_name, document_type, original_text, summary, key_points) VALUES (?, ?, ?, ?, ?, ?)',
      [1, documentName || 'Untitled', documentType || 'general', documentText, summary, keyPoints],
      function(err) {
        if (err) console.error('Database error:', err);
      }
    );

    res.json({ success: true, summary, keyPoints });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/documents', (req, res) => {
  db.all('SELECT * FROM legal_documents ORDER BY created_at DESC', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
    res.json({ success: true, documents: rows });
  });
});

module.exports = router;
