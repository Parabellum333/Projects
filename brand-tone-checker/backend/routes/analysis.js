const express = require('express');
const router = express.Router();
const db = require('../database');
const { analyzeBrandTone } = require('../openaiService');

// Analizează textul
router.post('/analyze', async (req, res) => {
  try {
    const { text, brandToneId } = req.body;

    if (!text || !brandToneId) {
      return res.status(400).json({ error: 'Textul și brandToneId sunt obligatorii' });
    }

    const brandTone = db.prepare('SELECT * FROM brand_tone WHERE id = ?').get(brandToneId);
    if (!brandTone) {
      return res.status(404).json({ error: 'Brand tone nu a fost găsit' });
    }

    // Analizează cu OpenAI
    const analysis = await analyzeBrandTone(text, brandTone);

    // Salvează în istoric
    const result = db.prepare(`
      INSERT INTO analysis_history (text_content, score, feedback, suggestions, brand_tone_id)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      text,
      analysis.score,
      analysis.feedback,
      JSON.stringify(analysis.suggestions),
      brandToneId
    );

    const historyItem = db.prepare('SELECT * FROM analysis_history WHERE id = ?').get(result.lastInsertRowid);

    res.json({
      ...analysis,
      id: historyItem.id,
      createdAt: historyItem.created_at
    });
  } catch (error) {
    console.error('Eroare la analiză:', error);
    res.status(500).json({ error: error.message });
  }
});

// Obține istoricul analizelor
router.get('/history', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const history = db.prepare(`
      SELECT ah.*, bt.name as brand_tone_name
      FROM analysis_history ah
      LEFT JOIN brand_tone bt ON ah.brand_tone_id = bt.id
      ORDER BY ah.created_at DESC
      LIMIT ?
    `).all(limit);

    res.json(history);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Obține detaliile unei analize
router.get('/history/:id', (req, res) => {
  try {
    const analysis = db.prepare(`
      SELECT ah.*, bt.name as brand_tone_name
      FROM analysis_history ah
      LEFT JOIN brand_tone bt ON ah.brand_tone_id = bt.id
      WHERE ah.id = ?
    `).get(req.params.id);

    if (!analysis) {
      return res.status(404).json({ error: 'Analiza nu a fost găsită' });
    }

    // Parsează sugestiile din JSON
    analysis.suggestions = JSON.parse(analysis.suggestions);

    res.json(analysis);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Șterge o analiză din istoric
router.delete('/history/:id', (req, res) => {
  try {
    const analysis = db.prepare('SELECT * FROM analysis_history WHERE id = ?').get(req.params.id);
    
    if (!analysis) {
      return res.status(404).json({ error: 'Analiza nu a fost găsită' });
    }

    db.prepare('DELETE FROM analysis_history WHERE id = ?').run(req.params.id);
    res.json({ message: 'Analiza ștearsă cu succes' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
