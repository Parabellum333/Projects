const express = require('express');
const router = express.Router();
const db = require('../models/database');
const BotService = require('../services/bot-service');

// Get all campaigns
router.get('/campaigns', async (req, res) => {
  try {
    const database = db.getDb();
    const campaigns = database.prepare(`
      SELECT * FROM campaigns 
      WHERE user_id = ? 
      ORDER BY created_at DESC
    `).all(req.user.id);
    
    res.json({ success: true, data: campaigns });
  } catch (error) {
    console.error('Error fetching campaigns:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create new campaign
router.post('/campaigns', async (req, res) => {
  try {
    const database = db.getDb();
    const {
      name, type, target_hashtags, target_keywords,
      comment_templates, max_likes_per_hour, max_comments_per_hour
    } = req.body;
    
    const result = database.prepare(`
      INSERT INTO campaigns (
        user_id, name, type, target_hashtags, target_keywords,
        comment_templates, max_likes_per_hour, max_comments_per_hour,
        is_active, started_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, CURRENT_TIMESTAMP)
    `).run(
      req.user.id, name, type,
      JSON.stringify(target_hashtags || []),
      JSON.stringify(target_keywords || []),
      JSON.stringify(comment_templates || []),
      max_likes_per_hour || 60,
      max_comments_per_hour || 30
    );
    
    res.json({ 
      success: true, 
      message: 'Campaign created successfully',
      campaignId: result.lastInsertRowid
    });
  } catch (error) {
    console.error('Error creating campaign:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Toggle campaign active/inactive
router.patch('/campaigns/:id/toggle', async (req, res) => {
  try {
    const database = db.getDb();
    const { id } = req.params;
    
    const campaign = database.prepare('SELECT * FROM campaigns WHERE id = ? AND user_id = ?').get(id, req.user.id);
    
    if (!campaign) {
      return res.status(404).json({ success: false, error: 'Campaign not found' });
    }
    
    database.prepare(`
      UPDATE campaigns 
      SET is_active = ?, ended_at = CASE WHEN ? = 0 THEN CURRENT_TIMESTAMP ELSE NULL END
      WHERE id = ?
    `).run(campaign.is_active ? 0 : 1, campaign.is_active ? 0 : 1, id);
    
    res.json({ 
      success: true, 
      message: `Campaign ${campaign.is_active ? 'paused' : 'resumed'}`,
      isActive: !campaign.is_active
    });
  } catch (error) {
    console.error('Error toggling campaign:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete campaign
router.delete('/campaigns/:id', async (req, res) => {
  try {
    const database = db.getDb();
    const { id } = req.params;
    
    database.prepare('DELETE FROM campaigns WHERE id = ? AND user_id = ?').run(id, req.user.id);
    
    res.json({ success: true, message: 'Campaign deleted' });
  } catch (error) {
    console.error('Error deleting campaign:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Start bot execution
router.post('/bot/start', async (req, res) => {
  try {
    const { campaignId } = req.body;
    
    // In production, this would start a background process
    // For now, we'll just acknowledge the request
    res.json({ 
      success: true, 
      message: 'Bot starting in background',
      campaignId
    });
  } catch (error) {
    console.error('Error starting bot:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Stop bot execution
router.post('/bot/stop', async (req, res) => {
  try {
    const { campaignId } = req.body;
    
    res.json({ 
      success: true, 
      message: 'Bot stopping',
      campaignId
    });
  } catch (error) {
    console.error('Error stopping bot:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get bot statistics
router.get('/stats', async (req, res) => {
  try {
    const database = db.getDb();
    
    const stats = database.prepare(`
      SELECT 
        COUNT(*) as total_campaigns,
        SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active_campaigns,
        SUM(total_likes) as total_likes,
        SUM(total_comments) as total_comments
      FROM campaigns
      WHERE user_id = ?
    `).get(req.user.id);
    
    res.json({ success: true, data: stats });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
