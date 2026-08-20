const express = require('express');
const db = require('../db/init');

const router = express.Router();

// Get all evaluations
router.get('/evaluations', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;
    
    const evaluations = db.prepare(`
      SELECT * FROM evaluations 
      ORDER BY created_at DESC 
      LIMIT ? OFFSET ?
    `).all(limit, offset);
    
    // Parse JSON fields
    const parsedEvaluations = evaluations.map(eval => ({
      ...eval,
      keyword_density: eval.keyword_density ? JSON.parse(eval.keyword_density) : {},
      suggestions: eval.suggestions ? JSON.parse(eval.suggestions) : []
    }));
    
    res.json(parsedEvaluations);
  } catch (error) {
    console.error('Error fetching evaluations:', error);
    res.status(500).json({ error: 'Failed to fetch evaluations' });
  }
});

// Get single evaluation by ID
router.get('/evaluations/:id', (req, res) => {
  try {
    const evaluation = db.prepare('SELECT * FROM evaluations WHERE id = ?').get(req.params.id);
    
    if (!evaluation) {
      return res.status(404).json({ error: 'Evaluation not found' });
    }
    
    // Parse JSON fields
    evaluation.keyword_density = JSON.parse(evaluation.keyword_density);
    evaluation.suggestions = JSON.parse(evaluation.suggestions);
    
    res.json(evaluation);
  } catch (error) {
    console.error('Error fetching evaluation:', error);
    res.status(500).json({ error: 'Failed to fetch evaluation' });
  }
});

// Create new evaluation
router.post('/evaluations', (req, res) => {
  try {
    const {
      url,
      title,
      keywords,
      metrics,
      suggestions,
      aiAnalysis
    } = req.body;
    
    const insert = db.prepare(`
      INSERT INTO evaluations (
        url,
        title,
        keywords,
        word_count,
        char_count,
        sentence_count,
        paragraph_count,
        avg_words_per_sentence,
        readability_score,
        keyword_density,
        suggestions,
        ai_analysis
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const result = insert.run(
      url || null,
      title || null,
      keywords || null,
      metrics?.wordCount || 0,
      metrics?.charCount || 0,
      metrics?.sentenceCount || 0,
      metrics?.paragraphCount || 0,
      parseFloat(metrics?.avgWordsPerSentence) || 0,
      parseFloat(metrics?.readabilityScore) || 0,
      JSON.stringify(metrics?.keywordDensity || {}),
      JSON.stringify(suggestions || []),
      aiAnalysis || null
    );
    
    res.json({
      id: result.lastInsertRowid,
      message: 'Evaluation saved successfully'
    });
  } catch (error) {
    console.error('Error saving evaluation:', error);
    res.status(500).json({ error: 'Failed to save evaluation' });
  }
});

// Update evaluation
router.put('/evaluations/:id', (req, res) => {
  try {
    const {
      url,
      title,
      keywords,
      metrics,
      suggestions,
      aiAnalysis
    } = req.body;
    
    const update = db.prepare(`
      UPDATE evaluations SET
        url = ?,
        title = ?,
        keywords = ?,
        word_count = ?,
        char_count = ?,
        sentence_count = ?,
        paragraph_count = ?,
        avg_words_per_sentence = ?,
        readability_score = ?,
        keyword_density = ?,
        suggestions = ?,
        ai_analysis = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    
    update.run(
      url || null,
      title || null,
      keywords || null,
      metrics?.wordCount || 0,
      metrics?.charCount || 0,
      metrics?.sentenceCount || 0,
      metrics?.paragraphCount || 0,
      parseFloat(metrics?.avgWordsPerSentence) || 0,
      parseFloat(metrics?.readabilityScore) || 0,
      JSON.stringify(metrics?.keywordDensity || {}),
      JSON.stringify(suggestions || []),
      aiAnalysis || null,
      req.params.id
    );
    
    res.json({ message: 'Evaluation updated successfully' });
  } catch (error) {
    console.error('Error updating evaluation:', error);
    res.status(500).json({ error: 'Failed to update evaluation' });
  }
});

// Delete evaluation
router.delete('/evaluations/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM evaluations WHERE id = ?').run(req.params.id);
    res.json({ message: 'Evaluation deleted successfully' });
  } catch (error) {
    console.error('Error deleting evaluation:', error);
    res.status(500).json({ error: 'Failed to delete evaluation' });
  }
});

// Get evaluations by URL
router.get('/evaluations/url/:url', (req, res) => {
  try {
    const evaluations = db.prepare(`
      SELECT * FROM evaluations 
      WHERE url LIKE ? 
      ORDER BY created_at DESC
    `).all(`%${req.params.url}%`);
    
    const parsedEvaluations = evaluations.map(eval => ({
      ...eval,
      keyword_density: eval.keyword_density ? JSON.parse(eval.keyword_density) : {},
      suggestions: eval.suggestions ? JSON.parse(eval.suggestions) : []
    }));
    
    res.json(parsedEvaluations);
  } catch (error) {
    console.error('Error fetching evaluations by URL:', error);
    res.status(500).json({ error: 'Failed to fetch evaluations' });
  }
});

// Get statistics
router.get('/evaluations/stats', (req, res) => {
  try {
    const stats = db.prepare(`
      SELECT 
        COUNT(*) as total_evaluations,
        AVG(word_count) as avg_word_count,
        AVG(readability_score) as avg_readability_score,
        MIN(created_at) as first_evaluation,
        MAX(created_at) as last_evaluation
      FROM evaluations
    `).get();
    
    res.json(stats);
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

module.exports = router;
