const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const logger = require('../config/logger');

// Save a session
router.post('/save', async (req, res) => {
  try {
    const { userId, name, tabs } = req.body;
    
    if (!userId || !name || !tabs) {
      return res.status(400).json({ error: 'User ID, name, and tabs are required' });
    }

    const id = uuidv4();
    const dbInstance = db.getDb();
    
    const stmt = dbInstance.prepare(`
      INSERT INTO saved_sessions (id, user_id, name, tabs_json)
      VALUES (?, ?, ?, ?)
    `);
    
    stmt.run(id, userId, name, JSON.stringify(tabs));
    
    res.json({ id, message: 'Session saved' });
  } catch (error) {
    logger.error('Error saving session:', error);
    res.status(500).json({ error: 'Failed to save session' });
  }
});

// Get all sessions for a user
router.get('/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const dbInstance = db.getDb();
    
    const stmt = dbInstance.prepare(`
      SELECT * FROM saved_sessions WHERE user_id = ? ORDER BY created_at DESC
    `);
    
    const sessions = stmt.all(userId);
    
    // Parse tabs_json for each session
    const parsedSessions = sessions.map(session => ({
      ...session,
      tabs: JSON.parse(session.tabs_json)
    }));
    
    res.json({ sessions: parsedSessions });
  } catch (error) {
    logger.error('Error fetching sessions:', error);
    res.status(500).json({ error: 'Failed to fetch sessions' });
  }
});

// Get a single session
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const dbInstance = db.getDb();
    
    const stmt = dbInstance.prepare('SELECT * FROM saved_sessions WHERE id = ?');
    const session = stmt.get(id);
    
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }
    
    session.tabs = JSON.parse(session.tabs_json);
    
    res.json({ session });
  } catch (error) {
    logger.error('Error fetching session:', error);
    res.status(500).json({ error: 'Failed to fetch session' });
  }
});

// Delete a session
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.body;
    
    const dbInstance = db.getDb();
    const stmt = dbInstance.prepare('DELETE FROM saved_sessions WHERE id = ? AND user_id = ?');
    const result = stmt.run(id, userId);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }
    
    res.json({ message: 'Session deleted' });
  } catch (error) {
    logger.error('Error deleting session:', error);
    res.status(500).json({ error: 'Failed to delete session' });
  }
});

// Update a session
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, tabs, userId } = req.body;
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const dbInstance = db.getDb();
    
    const updates = [];
    const values = [];
    
    if (name) {
      updates.push('name = ?');
      values.push(name);
    }
    
    if (tabs) {
      updates.push('tabs_json = ?');
      values.push(JSON.stringify(tabs));
    }
    
    if (updates.length === 0) {
      return res.status(400).json({ error: 'No updates provided' });
    }
    
    values.push(id, userId);
    
    const stmt = dbInstance.prepare(`
      UPDATE saved_sessions 
      SET ${updates.join(', ')}
      WHERE id = ? AND user_id = ?
    `);
    
    stmt.run(...values);
    
    res.json({ message: 'Session updated' });
  } catch (error) {
    logger.error('Error updating session:', error);
    res.status(500).json({ error: 'Failed to update session' });
  }
});

module.exports = router;
