const express = require('express');
const router = express.Router();
const db = require('../models/database');

// Get all trends
router.get('/', async (req, res) => {
  try {
    const database = db.getDb();
    const { type, limit = 50 } = req.query;
    
    let query = 'SELECT * FROM trends WHERE 1=1';
    const params = [];
    
    if (type) {
      query += ' AND trend_type = ?';
      params.push(type);
    }
    
    query += ' ORDER BY virality_score DESC LIMIT ?';
    params.push(parseInt(limit));
    
    const trends = database.prepare(query).all(...params);
    res.json({ success: true, data: trends });
  } catch (error) {
    console.error('Error fetching trends:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get trending sounds
router.get('/sounds', async (req, res) => {
  try {
    const database = db.getDb();
    const sounds = database.prepare(`
      SELECT * FROM trends 
      WHERE trend_type = 'sound'
      ORDER BY virality_score DESC 
      LIMIT 20
    `).all();
    
    res.json({ success: true, data: sounds });
  } catch (error) {
    console.error('Error fetching sounds:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get trending hashtags
router.get('/hashtags', async (req, res) => {
  try {
    const database = db.getDb();
    const hashtags = database.prepare(`
      SELECT * FROM trends 
      WHERE trend_type = 'hashtag'
      ORDER BY virality_score DESC 
      LIMIT 20
    `).all();
    
    res.json({ success: true, data: hashtags });
  } catch (error) {
    console.error('Error fetching hashtags:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get trend alerts for user
router.get('/alerts', async (req, res) => {
  try {
    const database = db.getDb();
    const alerts = database.prepare(`
      SELECT ta.*, t.name as trend_name, t.trend_type
      FROM trend_alerts ta
      JOIN trends t ON ta.trend_id = t.id
      WHERE ta.user_id = ?
      ORDER BY ta.created_at DESC
      LIMIT 50
    `).all(req.user.id);
    
    res.json({ success: true, data: alerts });
  } catch (error) {
    console.error('Error fetching alerts:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Mark alert as read
router.patch('/alerts/:id/read', async (req, res) => {
  try {
    const database = db.getDb();
    database.prepare('UPDATE trend_alerts SET is_read = 1 WHERE id = ? AND user_id = ?')
      .run(req.params.id, req.user.id);
    
    res.json({ success: true, message: 'Alert marked as read' });
  } catch (error) {
    console.error('Error marking alert:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
