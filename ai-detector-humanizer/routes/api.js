const express = require('express');
const router = express.Router();
const db = require('../database/init');
const { calculateAIScore } = require('../utils/detector');
const { humanizeText } = require('../utils/humanizer');

/**
 * POST /api/analyze
 * Analizează textul și returnează scorul AI
 */
router.post('/analyze', async (req, res) => {
  try {
    const { text } = req.body;
    
    if (!text || text.trim().length === 0) {
      return res.status(400).json({ error: 'Textul este necesar' });
    }
    
    const analysis = calculateAIScore(text);
    
    // Save to database
    const stmt = db.prepare(`
      INSERT INTO analyses (original_text, ai_score, cliches_found, repetitions_found)
      VALUES (?, ?, ?, ?)
    `);
    
    const result = stmt.run(
      text,
      analysis.score,
      JSON.stringify(analysis.cliches),
      JSON.stringify(analysis.repetitions)
    );
    
    res.json({
      id: result.lastInsertRowid,
      score: analysis.score,
      details: analysis.details,
      cliches: analysis.cliches,
      repetitions: analysis.repetitions
    });
  } catch (error) {
    console.error('Analysis error:', error);
    res.status(500).json({ error: 'Eroare la analizarea textului' });
  }
});

/**
 * POST /api/humanize
 * Umanizează textul folosind OpenAI
 */
router.post('/humanize', async (req, res) => {
  try {
    const { text } = req.body;
    
    if (!text || text.trim().length === 0) {
      return res.status(400).json({ error: 'Textul este necesar' });
    }
    
    const humanized = await humanizeText(text);
    
    // Update the latest analysis with humanized text
    const stmt = db.prepare(`
      UPDATE analyses 
      SET humanized_text = ?
      WHERE id = (SELECT MAX(id) FROM analyses)
    `);
    stmt.run(humanized);
    
    res.json({
      original: text,
      humanized: humanized
    });
  } catch (error) {
    console.error('Humanize error:', error);
    res.status(500).json({ error: 'Eroare la umanizarea textului' });
  }
});

/**
 * POST /api/analyze-and-humanize
 * Analizează și umanizează textul într-o singură cerere
 */
router.post('/analyze-and-humanize', async (req, res) => {
  try {
    const { text } = req.body;
    
    if (!text || text.trim().length === 0) {
      return res.status(400).json({ error: 'Textul este necesar' });
    }
    
    // Analyze first
    const analysis = calculateAIScore(text);
    
    // Then humanize
    const humanized = await humanizeText(text);
    
    // Save to database
    const stmt = db.prepare(`
      INSERT INTO analyses (original_text, ai_score, humanized_text, cliches_found, repetitions_found)
      VALUES (?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(
      text,
      analysis.score,
      humanized,
      JSON.stringify(analysis.cliches),
      JSON.stringify(analysis.repetitions)
    );
    
    res.json({
      id: result.lastInsertRowid,
      score: analysis.score,
      details: analysis.details,
      cliches: analysis.cliches,
      repetitions: analysis.repetitions,
      humanized: humanized
    });
  } catch (error) {
    console.error('Analyze and humanize error:', error);
    res.status(500).json({ error: 'Eroare la procesarea textului' });
  }
});

/**
 * GET /api/history
 * Returnează istoricul analizelor
 */
router.get('/history', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const offset = parseInt(req.query.offset) || 0;
    
    const stmt = db.prepare(`
      SELECT id, original_text, ai_score, humanized_text, cliches_found, repetitions_found, created_at
      FROM analyses
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `);
    
    const analyses = stmt.all(limit, offset).map(row => ({
      id: row.id,
      originalText: row.original_text,
      aiScore: row.ai_score,
      humanizedText: row.humanized_text,
      clichesFound: JSON.parse(row.cliches_found || '[]'),
      repetitionsFound: JSON.parse(row.repetitions_found || '[]'),
      createdAt: row.created_at
    }));
    
    res.json(analyses);
  } catch (error) {
    console.error('History error:', error);
    res.status(500).json({ error: 'Eroare la preluarea istoricului' });
  }
});

/**
 * GET /api/analysis/:id
 * Returnează o analiză specifică
 */
router.get('/analysis/:id', (req, res) => {
  try {
    const { id } = req.params;
    
    const stmt = db.prepare(`
      SELECT id, original_text, ai_score, humanized_text, cliches_found, repetitions_found, created_at
      FROM analyses
      WHERE id = ?
    `);
    
    const analysis = stmt.get(id);
    
    if (!analysis) {
      return res.status(404).json({ error: 'Analiza nu a fost găsită' });
    }
    
    res.json({
      id: analysis.id,
      originalText: analysis.original_text,
      aiScore: analysis.ai_score,
      humanizedText: analysis.humanized_text,
      clichesFound: JSON.parse(analysis.cliches_found || '[]'),
      repetitionsFound: JSON.parse(analysis.repetitions_found || '[]'),
      createdAt: analysis.created_at
    });
  } catch (error) {
    console.error('Get analysis error:', error);
    res.status(500).json({ error: 'Eroare la preluarea analizei' });
  }
});

module.exports = router;
