const express = require('express');
const router = express.Router();
const db = require('../models/database');

// Get all DM automations
router.get('/automations', async (req, res) => {
  try {
    const database = db.getDb();
    const automations = database.prepare(`
      SELECT * FROM dm_automations
      WHERE user_id = ?
      ORDER BY created_at DESC
    `).all(req.user.id);
    
    res.json({ success: true, data: automations });
  } catch (error) {
    console.error('Error fetching automations:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create DM automation
router.post('/automations', async (req, res) => {
  try {
    const database = db.getDb();
    const { trigger_keyword, trigger_comment_pattern, dm_message_template } = req.body;
    
    const result = database.prepare(`
      INSERT INTO dm_automations (
        user_id, trigger_keyword, trigger_comment_pattern, 
        dm_message_template, is_active
      ) VALUES (?, ?, ?, ?, 1)
    `).run(
      req.user.id,
      trigger_keyword,
      trigger_comment_pattern,
      dm_message_template
    );
    
    res.json({ 
      success: true, 
      message: 'DM automation created',
      automationId: result.lastInsertRowid
    });
  } catch (error) {
    console.error('Error creating automation:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Toggle automation
router.patch('/automations/:id/toggle', async (req, res) => {
  try {
    const database = db.getDb();
    const automation = database.prepare(
      'SELECT * FROM dm_automations WHERE id = ? AND user_id = ?'
    ).get(req.params.id, req.user.id);
    
    if (!automation) {
      return res.status(404).json({ success: false, error: 'Automation not found' });
    }
    
    database.prepare('UPDATE dm_automations SET is_active = ? WHERE id = ?')
      .run(automation.is_active ? 0 : 1, req.params.id);
    
    res.json({ success: true, isActive: !automation.is_active });
  } catch (error) {
    console.error('Error toggling automation:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get processed DM records
router.get('/records', async (req, res) => {
  try {
    const database = db.getDb();
    const { limit = 50 } = req.query;
    
    const records = database.prepare(`
      SELECT dr.*, da.trigger_keyword
      FROM dm_records dr
      JOIN dm_automations da ON dr.automation_id = da.id
      WHERE da.user_id = ?
      ORDER BY dr.processed_at DESC
      LIMIT ?
    `).all(req.user.id, parseInt(limit));
    
    res.json({ success: true, data: records });
  } catch (error) {
    console.error('Error fetching DM records:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
