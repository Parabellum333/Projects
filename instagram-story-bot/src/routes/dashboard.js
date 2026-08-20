const express = require('express');
const router = express.Router();

// GET / - Dashboard home
router.get('/', (req, res) => {
  try {
    const dbService = req.app.get('databaseService');
    const stats = dbService.getOverallStats();
    res.render('dashboard', { stats });
  } catch (error) {
    res.status(500).send('Error loading dashboard');
  }
});

// GET /interactions - View all interactions
router.get('/interactions', (req, res) => {
  try {
    const dbService = req.app.get('databaseService');
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;
    const interactions = dbService.getInteractions(limit, offset);
    const total = dbService.getTotalInteractionsCount();
    res.render('interactions', { interactions, total, offset, limit });
  } catch (error) {
    res.status(500).send('Error loading interactions');
  }
});

// GET /settings - Bot settings page
router.get('/settings', (req, res) => {
  try {
    const dbService = req.app.get('databaseService');
    const settingsRows = dbService.getAllSettings();
    const settings = {};
    settingsRows.forEach(s => {
      settings[s.key] = s.value;
    });
    res.render('settings', { settings });
  } catch (error) {
    res.status(500).send('Error loading settings');
  }
});

// GET /stats - Statistics page
router.get('/stats', (req, res) => {
  try {
    const dbService = req.app.get('databaseService');
    const overallStats = dbService.getOverallStats();
    const dailyStats = dbService.getDailyStats(30);
    res.render('stats', { overallStats, dailyStats });
  } catch (error) {
    res.status(500).send('Error loading statistics');
  }
});

module.exports = router;
