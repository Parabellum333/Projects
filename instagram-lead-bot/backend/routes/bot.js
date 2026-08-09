const express = require('express');
const router = express.Router();
const botService = require('../services/botService');
const leadService = require('../services/leadService');

/**
 * GET /api/bot/status - Get bot status
 */
router.get('/status', (req, res) => {
  try {
    const status = botService.getStatus();
    res.json({ success: true, data: status });
  } catch (error) {
    console.error('Error fetching bot status:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/bot/start - Start the bot
 */
router.post('/start', (req, res) => {
  try {
    const { postId, pollInterval } = req.body;
    
    if (!postId) {
      return res.status(400).json({ success: false, error: 'Post ID is required' });
    }

    const interval = pollInterval || 5; // Default 5 minutes
    const started = botService.start(postId, interval);

    if (started) {
      res.json({ success: true, message: 'Bot started successfully', data: { postId, pollInterval: interval } });
    } else {
      res.status(400).json({ success: false, error: 'Bot is already running' });
    }
  } catch (error) {
    console.error('Error starting bot:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/bot/stop - Stop the bot
 */
router.post('/stop', (req, res) => {
  try {
    const stopped = botService.stop();

    if (stopped) {
      res.json({ success: true, message: 'Bot stopped successfully' });
    } else {
      res.status(400).json({ success: false, error: 'Bot is not running' });
    }
  } catch (error) {
    console.error('Error stopping bot:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/bot/check-now - Trigger immediate check
 */
router.post('/check-now', async (req, res) => {
  try {
    const postId = process.env.INSTAGRAM_POST_ID;
    
    if (!postId) {
      return res.status(400).json({ success: false, error: 'No post ID configured' });
    }

    await botService.checkComments(postId);
    res.json({ success: true, message: 'Comments checked successfully' });
  } catch (error) {
    console.error('Error checking comments:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/bot/clear-cache - Clear processed comments cache
 */
router.post('/clear-cache', (req, res) => {
  try {
    botService.clearCache();
    res.json({ success: true, message: 'Cache cleared successfully' });
  } catch (error) {
    console.error('Error clearing cache:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/bot/logs - Get bot logs
 */
router.get('/logs', (req, res) => {
  try {
    const { limit } = req.query;
    const logs = leadService.getLogs(limit ? parseInt(limit) : 50);
    res.json({ success: true, data: logs });
  } catch (error) {
    console.error('Error fetching logs:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
