const express = require('express');
const router = express.Router();
const db = require('../models/database');

// Get follower statistics
router.get('/stats', async (req, res) => {
  try {
    const database = db.getDb();
    const { days = 30 } = req.query;
    
    const stats = database.prepare(`
      SELECT 
        snapshot_date,
        follower_count,
        following_count,
        likes_count,
        video_count,
        growth_rate
      FROM followers
      WHERE user_id = ?
        AND snapshot_date >= date('now', '-' || ? || ' days')
      ORDER BY snapshot_date DESC
    `).all(req.user.id, parseInt(days));
    
    res.json({ success: true, data: stats });
  } catch (error) {
    console.error('Error fetching follower stats:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get follower demographics
router.get('/demographics', async (req, res) => {
  try {
    const database = db.getDb();
    
    const demographics = {
      countries: database.prepare(`
        SELECT country, percentage
        FROM follower_demographics
        WHERE user_id = ?
        ORDER BY percentage DESC
      `).all(req.user.id),
      
      age: database.prepare(`
        SELECT age_range, percentage
        FROM follower_demographics
        WHERE user_id = ?
        AND age_range IS NOT NULL
        ORDER BY percentage DESC
      `).all(req.user.id),
      
      gender: database.prepare(`
        SELECT gender, percentage
        FROM follower_demographics
        WHERE user_id = ?
        AND gender IS NOT NULL
        ORDER BY percentage DESC
      `).all(req.user.id)
    };
    
    res.json({ success: true, data: demographics });
  } catch (error) {
    console.error('Error fetching demographics:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get top content
router.get('/top-content', async (req, res) => {
  try {
    const database = db.getDb();
    const { limit = 10 } = req.query;
    
    const content = database.prepare(`
      SELECT * FROM top_content
      WHERE user_id = ?
      ORDER BY performance_score DESC
      LIMIT ?
    `).all(req.user.id, parseInt(limit));
    
    res.json({ success: true, data: content });
  } catch (error) {
    console.error('Error fetching top content:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get growth analytics
router.get('/growth', async (req, res) => {
  try {
    const database = db.getDb();
    const { period = '30' } = req.query;
    
    const growth = database.prepare(`
      SELECT 
        snapshot_date,
        follower_count,
        growth_rate,
        LAG(follower_count) OVER (ORDER BY snapshot_date) as prev_followers
      FROM followers
      WHERE user_id = ?
        AND snapshot_date >= date('now', '-' || ? || ' days')
      ORDER BY snapshot_date
    `).all(req.user.id, parseInt(period));
    
    res.json({ success: true, data: growth });
  } catch (error) {
    console.error('Error fetching growth data:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
