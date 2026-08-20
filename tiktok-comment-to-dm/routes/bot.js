const express = require('express');
const router = express.Router();
const botService = require('../services/bot');

/**
 * GET /bot/status
 * Get current bot status
 */
router.get('/status', (req, res) => {
  try {
    const status = botService.getStatus();
    res.json({
      success: true,
      data: status,
    });
  } catch (error) {
    console.error('Error fetching bot status:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch bot status',
    });
  }
});

/**
 * POST /bot/start
 * Start the bot
 */
router.post('/start', (req, res) => {
  try {
    const intervalMs = req.body.interval || 60000; // Default 1 minute
    botService.start(intervalMs);
    
    res.json({
      success: true,
      message: 'Bot started successfully',
      data: botService.getStatus(),
    });
  } catch (error) {
    console.error('Error starting bot:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to start bot',
    });
  }
});

/**
 * POST /bot/stop
 * Stop the bot
 */
router.post('/stop', (req, res) => {
  try {
    botService.stop();
    
    res.json({
      success: true,
      message: 'Bot stopped successfully',
      data: botService.getStatus(),
    });
  } catch (error) {
    console.error('Error stopping bot:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to stop bot',
    });
  }
});

/**
 * POST /bot/process
 * Trigger immediate comment processing
 */
router.post('/process', async (req, res) => {
  try {
    const stats = await botService.processVideoComments();
    
    res.json({
      success: true,
      message: 'Processing complete',
      data: stats,
    });
  } catch (error) {
    console.error('Error processing comments:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to process comments',
    });
  }
});

module.exports = router;
