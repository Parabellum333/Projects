const express = require('express');
const router = express.Router();
const db = require('../models/database');

// Get live sessions
router.get('/sessions', async (req, res) => {
  try {
    const database = db.getDb();
    const sessions = database.prepare(`
      SELECT * FROM live_sessions
      WHERE user_id = ?
      ORDER BY created_at DESC
    `).all(req.user.id);
    
    res.json({ success: true, data: sessions });
  } catch (error) {
    console.error('Error fetching live sessions:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create poll for live session
router.post('/sessions/:sessionId/polls', async (req, res) => {
  try {
    const database = db.getDb();
    const { question, options } = req.body;
    
    const result = database.prepare(`
      INSERT INTO live_polls (session_id, question, options, votes)
      VALUES (?, ?, ?, ?)
    `).run(
      req.params.sessionId,
      question,
      JSON.stringify(options),
      JSON.stringify(options.map(() => 0))
    );
    
    res.json({ 
      success: true, 
      message: 'Poll created',
      pollId: result.lastInsertRowid
    });
  } catch (error) {
    console.error('Error creating poll:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update poll votes
router.patch('/polls/:id/vote', async (req, res) => {
  try {
    const database = db.getDb();
    const { optionIndex } = req.body;
    
    const poll = database.prepare('SELECT * FROM live_polls WHERE id = ?').get(req.params.id);
    
    if (!poll) {
      return res.status(404).json({ success: false, error: 'Poll not found' });
    }
    
    const votes = JSON.parse(poll.votes);
    votes[optionIndex] = (votes[optionIndex] || 0) + 1;
    
    database.prepare('UPDATE live_polls SET votes = ? WHERE id = ?')
      .run(JSON.stringify(votes), req.params.id);
    
    res.json({ success: true, data: { votes } });
  } catch (error) {
    console.error('Error updating poll:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update donation goal
router.patch('/sessions/:id/donations', async (req, res) => {
  try {
    const database = db.getDb();
    const { amount } = req.body;
    
    database.prepare(`
      UPDATE live_sessions 
      SET current_donations = current_donations + ?
      WHERE id = ? AND user_id = ?
    `).run(amount || 0, req.params.id, req.user.id);
    
    res.json({ success: true, message: 'Donation updated' });
  } catch (error) {
    console.error('Error updating donation:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
