const express = require('express');
const router = express.Router();
const db = require('../models/database');

// Get collected ads
router.get('/ads', async (req, res) => {
  try {
    const database = db.getDb();
    const { limit = 50, category, isActive } = req.query;
    
    let query = 'SELECT * FROM ads WHERE 1=1';
    const params = [];
    
    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }
    
    if (isActive !== undefined) {
      query += ' AND is_active = ?';
      params.push(isActive === 'true' ? 1 : 0);
    }
    
    query += ' ORDER BY created_at DESC LIMIT ?';
    params.push(parseInt(limit));
    
    const ads = database.prepare(query).all(...params);
    res.json({ success: true, data: ads });
  } catch (error) {
    console.error('Error fetching ads:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Add ad from Chrome extension
router.post('/ads', async (req, res) => {
  try {
    const database = db.getDb();
    const {
      ad_id, advertiser_name, advertiser_id, video_url,
      thumbnail_url, description, call_to_action, landing_page_url,
      impressions, likes_count, comments_count, shares_count,
      category, collected_by_extension
    } = req.body;
    
    // Check if ad exists
    const existing = database.prepare('SELECT id FROM ads WHERE ad_id = ?').get(ad_id);
    
    if (existing) {
      database.prepare(`
        UPDATE ads SET
          impressions = ?, likes_count = ?, comments_count = ?,
          shares_count = ?, last_seen = CURRENT_TIMESTAMP,
          is_active = 1, updated_at = CURRENT_TIMESTAMP
        WHERE ad_id = ?
      `).run(impressions, likes_count, comments_count, shares_count, ad_id);
    } else {
      database.prepare(`
        INSERT INTO ads (
          ad_id, advertiser_name, advertiser_id, video_url,
          thumbnail_url, description, call_to_action, landing_page_url,
          impressions, likes_count, comments_count, shares_count,
          category, collected_by_extension, first_seen
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `).run(
        ad_id, advertiser_name, advertiser_id, video_url,
        thumbnail_url, description, call_to_action, landing_page_url,
        impressions || 0, likes_count || 0, comments_count || 0,
        shares_count || 0, category, collected_by_extension || 0
      );
    }
    
    res.json({ success: true, message: 'Ad saved successfully' });
  } catch (error) {
    console.error('Error saving ad:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get ad statistics
router.get('/stats', async (req, res) => {
  try {
    const database = db.getDb();
    
    const stats = database.prepare(`
      SELECT 
        COUNT(*) as total_ads,
        SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active_ads,
        AVG(engagement_rate) as avg_engagement_rate,
        SUM(likes_count) as total_likes,
        SUM(comments_count) as total_comments
      FROM ads
    `).get();
    
    res.json({ success: true, data: stats });
  } catch (error) {
    console.error('Error fetching ad stats:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Search ads
router.get('/ads/search', async (req, res) => {
  try {
    const database = db.getDb();
    const { keyword, advertiser } = req.query;
    
    let query = 'SELECT * FROM ads WHERE 1=1';
    const params = [];
    
    if (keyword) {
      query += ' AND (description LIKE ? OR call_to_action LIKE ?)';
      params.push(`%${keyword}%`, `%${keyword}%`);
    }
    
    if (advertiser) {
      query += ' AND advertiser_name LIKE ?';
      params.push(`%${advertiser}%`);
    }
    
    query += ' ORDER BY engagement_rate DESC LIMIT 50';
    
    const ads = database.prepare(query).all(...params);
    res.json({ success: true, data: ads });
  } catch (error) {
    console.error('Error searching ads:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
