const express = require('express');
const router = express.Router();
const db = require('../config/database');
const openAIService = require('../services/OpenAIService');

const SUPPORTED_LANGUAGES = ['javascript', 'python', 'java', 'cpp', 'c++', 'typescript', 'go', 'rust'];
const OPERATIONS = ['complete', 'debug', 'explain', 'optimize', 'convert'];

router.get('/', (req, res) => {
  res.render('pages/code-assistant', { 
    title: 'Code Assistant',
    languages: SUPPORTED_LANGUAGES,
    operations: OPERATIONS
  });
});

router.post('/assist', async (req, res) => {
  try {
    const { code, language, operation } = req.body;
    
    if (!code) {
      return res.status(400).json({ success: false, error: 'Code is required' });
    }

    const lang = language || 'javascript';
    const op = operation || 'explain';

    if (!SUPPORTED_LANGUAGES.includes(lang.toLowerCase())) {
      return res.status(400).json({ success: false, error: 'Unsupported language' });
    }

    if (!OPERATIONS.includes(op)) {
      return res.status(400).json({ success: false, error: 'Unsupported operation' });
    }

    const result = await openAIService.assistWithCode(code, lang, op);

    db.run(
      'INSERT INTO code_snippets (user_id, language, code_input, code_output, operation_type, explanation) VALUES (?, ?, ?, ?, ?, ?)',
      [1, lang, code, result, op, result],
      function(err) {
        if (err) console.error('Database error:', err);
      }
    );

    res.json({ success: true, result, language: lang, operation: op });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/snippets', (req, res) => {
  db.all('SELECT * FROM code_snippets ORDER BY created_at DESC LIMIT 50', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
    res.json({ success: true, snippets: rows });
  });
});

module.exports = router;
