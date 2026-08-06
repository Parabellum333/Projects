const express = require('express');
const router = express.Router();

/**
 * GET /
 * Dashboard home page
 */
router.get('/', (req, res) => {
  res.render('dashboard', {
    title: 'Dashboard - TikTok Comment to DM Bot',
    currentPage: 'dashboard',
  });
});

/**
 * GET /leads
 * Leads management page
 */
router.get('/leads', (req, res) => {
  res.render('leads', {
    title: 'Leads - TikTok Comment to DM Bot',
    currentPage: 'leads',
  });
});

/**
 * GET /comments
 * Comments monitoring page
 */
router.get('/comments', (req, res) => {
  res.render('comments', {
    title: 'Comments - TikTok Comment to DM Bot',
    currentPage: 'comments',
  });
});

/**
 * GET /settings
 * Bot settings page
 */
router.get('/settings', (req, res) => {
  res.render('settings', {
    title: 'Settings - TikTok Comment to DM Bot',
    currentPage: 'settings',
  });
});

module.exports = router;
