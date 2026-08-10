const express = require('express');
const router = express.Router();
const db = require('../database/db');
const { completeCode, debugCode, explainCode, SUPPORTED_LANGUAGES } = require('../services/openaiService');

// Get dashboard with history
router.get('/', (req, res) => {
  const sql = 'SELECT * FROM history ORDER BY created_at DESC LIMIT 50';
  
  db.all(sql, [], (err, rows) => {
    if (err) {
      console.error('Error fetching history:', err.message);
      return res.render('index', { 
        error: 'Failed to load history', 
        history: [],
        supportedLanguages: SUPPORTED_LANGUAGES
      });
    }
    
    res.render('index', { 
      error: null, 
      history: rows,
      supportedLanguages: SUPPORTED_LANGUAGES
    });
  });
});

// Complete code endpoint
router.post('/complete', async (req, res) => {
  try {
    const { prompt, language, existingCode } = req.body;
    
    if (!prompt || !language) {
      return res.status(400).json({ error: 'Prompt and language are required' });
    }
    
    const completedCode = await completeCode(prompt, language, existingCode);
    
    // Save to history
    const sql = `INSERT INTO history (prompt, language, action_type, input_code, output_code) 
                 VALUES (?, ?, ?, ?, ?)`;
    
    db.run(sql, [prompt, language, 'complete', existingCode || null, completedCode], function(err) {
      if (err) {
        console.error('Error saving to history:', err.message);
      }
    });
    
    res.json({ success: true, code: completedCode });
  } catch (error) {
    console.error('Error completing code:', error.message);
    res.status(500).json({ error: 'Failed to complete code', details: error.message });
  }
});

// Debug code endpoint
router.post('/debug', async (req, res) => {
  try {
    const { code, language } = req.body;
    
    if (!code || !language) {
      return res.status(400).json({ error: 'Code and language are required' });
    }
    
    const result = await debugCode(code, language);
    
    // Save to history
    const sql = `INSERT INTO history (prompt, language, action_type, input_code, output_code, explanation) 
                 VALUES (?, ?, ?, ?, ?, ?)`;
    
    db.run(sql, [
      'Debug code', 
      language, 
      'debug', 
      code, 
      result.correctedCode,
      result.errors
    ], function(err) {
      if (err) {
        console.error('Error saving to history:', err.message);
      }
    });
    
    res.json({ success: true, ...result });
  } catch (error) {
    console.error('Error debugging code:', error.message);
    res.status(500).json({ error: 'Failed to debug code', details: error.message });
  }
});

// Explain code endpoint
router.post('/explain', async (req, res) => {
  try {
    const { code, language } = req.body;
    
    if (!code || !language) {
      return res.status(400).json({ error: 'Code and language are required' });
    }
    
    const explanation = await explainCode(code, language);
    
    // Save to history
    const sql = `INSERT INTO history (prompt, language, action_type, input_code, output_code, explanation) 
                 VALUES (?, ?, ?, ?, ?, ?)`;
    
    db.run(sql, [
      'Explain code', 
      language, 
      'explain', 
      code, 
      'Explanation provided',
      explanation
    ], function(err) {
      if (err) {
        console.error('Error saving to history:', err.message);
      }
    });
    
    res.json({ success: true, explanation });
  } catch (error) {
    console.error('Error explaining code:', error.message);
    res.status(500).json({ error: 'Failed to explain code', details: error.message });
  }
});

// Get history item by ID
router.get('/history/:id', (req, res) => {
  const sql = 'SELECT * FROM history WHERE id = ?';
  
  db.get(sql, [req.params.id], (err, row) => {
    if (err) {
      console.error('Error fetching history item:', err.message);
      return res.status(500).json({ error: 'Failed to fetch history item' });
    }
    
    if (!row) {
      return res.status(404).json({ error: 'History item not found' });
    }
    
    res.json(row);
  });
});

// Delete history item
router.delete('/history/:id', (req, res) => {
  const sql = 'DELETE FROM history WHERE id = ?';
  
  db.run(sql, [req.params.id], function(err) {
    if (err) {
      console.error('Error deleting history item:', err.message);
      return res.status(500).json({ error: 'Failed to delete history item' });
    }
    
    res.json({ success: true, message: 'History item deleted' });
  });
});

// Clear all history
router.delete('/history', (req, res) => {
  const sql = 'DELETE FROM history';
  
  db.run(sql, [], function(err) {
    if (err) {
      console.error('Error clearing history:', err.message);
      return res.status(500).json({ error: 'Failed to clear history' });
    }
    
    res.json({ success: true, message: 'History cleared' });
  });
});

module.exports = router;
