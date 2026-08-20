const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const logger = require('../config/logger');
const aiService = require('../services/ai-service');

// Create a new meeting record
router.post('/', async (req, res) => {
  try {
    const { userId, title, url, platform, startTime } = req.body;
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const id = uuidv4();
    const dbInstance = db.getDb();
    
    const stmt = dbInstance.prepare(`
      INSERT INTO meetings (id, user_id, title, url, platform, start_time, status)
      VALUES (?, ?, ?, ?, ?, ?, 'recording')
    `);
    
    stmt.run(id, userId, title || 'Untitled Meeting', url, platform, startTime || new Date().toISOString());
    
    res.json({ id, message: 'Meeting created' });
  } catch (error) {
    logger.error('Error creating meeting:', error);
    res.status(500).json({ error: 'Failed to create meeting' });
  }
});

// End meeting and generate transcript/summary
router.post('/:id/end', async (req, res) => {
  try {
    const { id } = req.params;
    const { transcript, userId } = req.body;
    
    if (!transcript) {
      return res.status(400).json({ error: 'Transcript is required' });
    }

    const dbInstance = db.getDb();
    
    // Generate summary using AI
    const summary = await aiService.generateSummary(transcript, 300);
    
    const stmt = dbInstance.prepare(`
      UPDATE meetings 
      SET transcript = ?, summary = ?, end_time = ?, status = 'completed'
      WHERE id = ? AND user_id = ?
    `);
    
    stmt.run(transcript, summary, new Date().toISOString(), id, userId);
    
    res.json({ summary, message: 'Meeting ended and summarized' });
  } catch (error) {
    logger.error('Error ending meeting:', error);
    res.status(500).json({ error: 'Failed to end meeting' });
  }
});

// Get all meetings for a user
router.get('/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const dbInstance = db.getDb();
    
    const stmt = dbInstance.prepare(`
      SELECT * FROM meetings WHERE user_id = ? ORDER BY created_at DESC
    `);
    
    const meetings = stmt.all(userId);
    
    res.json({ meetings });
  } catch (error) {
    logger.error('Error fetching meetings:', error);
    res.status(500).json({ error: 'Failed to fetch meetings' });
  }
});

// Get single meeting
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const dbInstance = db.getDb();
    
    const stmt = dbInstance.prepare('SELECT * FROM meetings WHERE id = ?');
    const meeting = stmt.get(id);
    
    if (!meeting) {
      return res.status(404).json({ error: 'Meeting not found' });
    }
    
    res.json({ meeting });
  } catch (error) {
    logger.error('Error fetching meeting:', error);
    res.status(500).json({ error: 'Failed to fetch meeting' });
  }
});

// Delete meeting
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.body;
    
    const dbInstance = db.getDb();
    const stmt = dbInstance.prepare('DELETE FROM meetings WHERE id = ? AND user_id = ?');
    const result = stmt.run(id, userId);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Meeting not found' });
    }
    
    res.json({ message: 'Meeting deleted' });
  } catch (error) {
    logger.error('Error deleting meeting:', error);
    res.status(500).json({ error: 'Failed to delete meeting' });
  }
});

module.exports = router;
