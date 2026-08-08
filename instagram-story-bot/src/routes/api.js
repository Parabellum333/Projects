const express = require('express');
const router = express.Router();

// GET /api/stats - Get overall statistics
router.get('/stats', (req, res) => {
  try {
    const dbService = req.app.get('databaseService');
    const stats = dbService.getOverallStats();
    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/stats/daily - Get daily statistics
router.get('/stats/daily', (req, res) => {
  try {
    const dbService = req.app.get('databaseService');
    const days = parseInt(req.query.days) || 7;
    const stats = dbService.getDailyStats(days);
    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/interactions - Get recent interactions
router.get('/interactions', (req, res) => {
  try {
    const dbService = req.app.get('databaseService');
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;
    const interactions = dbService.getInteractions(limit, offset);
    const total = dbService.getTotalInteractionsCount();
    res.json({ success: true, data: interactions, total });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/settings - Get all settings
router.get('/settings', (req, res) => {
  try {
    const dbService = req.app.get('databaseService');
    const settings = dbService.getAllSettings();
    const settingsObj = {};
    settings.forEach(s => {
      settingsObj[s.key] = s.value;
    });
    res.json({ success: true, data: settingsObj });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PUT /api/settings/:key - Update a setting
router.put('/settings/:key', (req, res) => {
  try {
    const dbService = req.app.get('databaseService');
    const { key } = req.params;
    const { value } = req.body;
    
    if (value === undefined) {
      return res.status(400).json({ success: false, error: 'Value is required' });
    }
    
    dbService.updateSetting(key, value);
    res.json({ success: true, message: 'Setting updated' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/bot/check - Manual trigger for bot check
router.post('/bot/check', async (req, res) => {
  try {
    const botService = req.app.get('botService');
    const results = await botService.triggerCheck();
    res.json({ success: true, data: results });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/bot/start - Start bot polling
router.post('/bot/start', (req, res) => {
  try {
    const botService = req.app.get('botService');
    const intervalMs = parseInt(req.query.interval) || 60000;
    botService.startPolling(intervalMs);
    res.json({ success: true, message: 'Bot started' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/bot/stop - Stop bot polling
router.post('/bot/stop', (req, res) => {
  try {
    const botService = req.app.get('botService');
    botService.stopPolling();
    res.json({ success: true, message: 'Bot stopped' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
