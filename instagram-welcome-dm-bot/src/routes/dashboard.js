const express = require('express');
const router = express.Router();
const dmService = require('../services/dmService');

// Dashboard home
router.get('/', async (req, res) => {
  try {
    const stats = await dmService.getStatistics();
    res.render('dashboard', {
      title: 'Dashboard - Instagram Welcome DM Bot',
      stats
    });
  } catch (error) {
    console.error('Error loading dashboard:', error.message);
    res.render('dashboard', {
      title: 'Dashboard - Instagram Welcome DM Bot',
      stats: { error: 'Failed to load statistics' },
      errorMessage: 'Failed to load dashboard data'
    });
  }
});

// API endpoint for statistics
router.get('/api/stats', async (req, res) => {
  try {
    const stats = await dmService.getStatistics();
    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// API endpoint to trigger manual DM processing
router.post('/api/process-followers', async (req, res) => {
  try {
    const result = await dmService.processNewFollowers();
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// View DM logs
router.get('/logs', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const db = require('../models/database');
    const logs = await db.getDMLogs(page, 50);
    const total = await db.getTotalDMCount();
    
    res.render('logs', {
      title: 'DM Logs - Instagram Welcome DM Bot',
      logs,
      currentPage: page,
      totalPages: Math.ceil(total / 50),
      total
    });
  } catch (error) {
    console.error('Error loading logs:', error.message);
    res.render('logs', {
      title: 'DM Logs - Instagram Welcome DM Bot',
      logs: [],
      currentPage: 1,
      totalPages: 0,
      total: 0,
      errorMessage: 'Failed to load logs'
    });
  }
});

// A/B Test configuration page
router.get('/ab-test', (req, res) => {
  const abTestRatio = parseInt(process.env.AB_TEST_RATIO) || 50;
  const landingPageURL = process.env.LANDING_PAGE_URL || '';
  
  res.render('abtest', {
    title: 'A/B Test Configuration - Instagram Welcome DM Bot',
    currentRatio: abTestRatio,
    landingPageURL,
    variantA: `👋 Bun venit! Mulțumim că ne urmărești!\n\nAvem o ofertă specială pentru tine: ${landingPageURL}\n\nNu ezita să ne contactezi dacă ai întrebări!`,
    variantB: `Salut! 🎉 Suntem încântați să te avem ca follower!\n\nCheck out oferta noastră exclusivă: ${landingPageURL}\n\nRăspundem rapid la orice mesaj!`
  });
});

module.exports = router;
