const express = require('express');
const router = express.Router();

/**
 * GET / - Pagina principală
 */
router.get('/', (req, res) => {
  res.render('index', { 
    title: 'AI Detector & Humanizer',
    activeTab: 'detector'
  });
});

/**
 * GET /dashboard - Dashboard cu istoric
 */
router.get('/dashboard', (req, res) => {
  res.render('dashboard', { 
    title: 'Dashboard - Istoric Analize',
    activeTab: 'dashboard'
  });
});

module.exports = router;
