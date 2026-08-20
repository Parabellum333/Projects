const express = require('express');
const router = express.Router();
const db = require('../models/database');

// Get scheduled posts
router.get('/posts', async (req, res) => {
  try {
    const database = db.getDb();
    const { status } = req.query;
    
    let query = 'SELECT * FROM scheduled_posts WHERE user_id = ?';
    const params = [req.user.id];
    
    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }
    
    query += ' ORDER BY scheduled_time ASC';
    
    const posts = database.prepare(query).all(...params);
    res.json({ success: true, data: posts });
  } catch (error) {
    console.error('Error fetching scheduled posts:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Schedule new post
router.post('/posts', async (req, res) => {
  try {
    const database = db.getDb();
    const { video_path, caption, hashtags, scheduled_time } = req.body;
    
    const result = database.prepare(`
      INSERT INTO scheduled_posts (
        user_id, video_path, caption, hashtags, scheduled_time, status
      ) VALUES (?, ?, ?, ?, ?, 'scheduled')
    `).run(
      req.user.id,
      video_path,
      caption,
      JSON.stringify(hashtags || []),
      scheduled_time
    );
    
    res.json({ 
      success: true, 
      message: 'Post scheduled successfully',
      postId: result.lastInsertRowid
    });
  } catch (error) {
    console.error('Error scheduling post:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Cancel scheduled post
router.patch('/posts/:id/cancel', async (req, res) => {
  try {
    const database = db.getDb();
    
    database.prepare(`
      UPDATE scheduled_posts 
      SET status = 'cancelled'
      WHERE id = ? AND user_id = ?
    `).run(req.params.id, req.user.id);
    
    res.json({ success: true, message: 'Post cancelled' });
  } catch (error) {
    console.error('Error cancelling post:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get analytics dashboard
router.get('/analytics', async (req, res) => {
  try {
    const database = db.getDb();
    const { days = 30 } = req.query;
    
    const analytics = database.prepare(`
      SELECT 
        date,
        metric_type,
        metric_name,
        SUM(metric_value) as total_value
      FROM analytics
      WHERE user_id = ?
        AND date >= date('now', '-' || ? || ' days')
      GROUP BY date, metric_type, metric_name
      ORDER BY date DESC
    `).all(req.user.id, parseInt(days));
    
    res.json({ success: true, data: analytics });
  } catch (error) {
    console.error('Error fetching analytics:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get KPI summary
router.get('/kpi', async (req, res) => {
  try {
    const database = db.getDb();
    
    const kpi = database.prepare(`
      SELECT 
        COUNT(*) as total_posts,
        SUM(CASE WHEN status = 'posted' THEN 1 ELSE 0 END) as posted_count,
        SUM(CASE WHEN status = 'scheduled' THEN 1 ELSE 0 END) as scheduled_count,
        SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed_count
      FROM scheduled_posts
      WHERE user_id = ?
    `).get(req.user.id);
    
    res.json({ success: true, data: kpi });
  } catch (error) {
    console.error('Error fetching KPI:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
