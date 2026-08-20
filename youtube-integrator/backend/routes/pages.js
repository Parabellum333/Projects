const express = require('express');
const path = require('path');

const router = express.Router();

// Home page
router.get('/', (req, res) => {
  res.render('index', {
    title: 'YouTube Integrator',
    authenticated: !!req.session.userId,
    user: req.session.user || null
  });
});

// Login page
router.get('/login', (req, res) => {
  if (req.session.userId) {
    return res.redirect('/dashboard');
  }
  res.render('login', {
    title: 'Login',
    error: req.query.error || null
  });
});

// Dashboard
router.get('/dashboard', (req, res) => {
  if (!req.session.userId) {
    return res.redirect('/login');
  }
  
  res.render('dashboard/index', {
    title: 'Dashboard',
    user: req.session.user
  });
});

// SEO & Analytics page
router.get('/seo', (req, res) => {
  if (!req.session.userId) {
    return res.redirect('/login');
  }
  
  res.render('dashboard/seo', {
    title: 'SEO & Analytics',
    user: req.session.user
  });
});

// Video Summary page
router.get('/summary', (req, res) => {
  if (!req.session.userId) {
    return res.redirect('/login');
  }
  
  res.render('dashboard/summary', {
    title: 'AI Summaries',
    user: req.session.user
  });
});

// SponsorBlock page
router.get('/sponsorblock', (req, res) => {
  if (!req.session.userId) {
    return res.redirect('/login');
  }
  
  res.render('dashboard/sponsorblock', {
    title: 'SponsorBlock',
    user: req.session.user
  });
});

// Members page
router.get('/members', (req, res) => {
  if (!req.session.userId) {
    return res.redirect('/login');
  }
  
  res.render('dashboard/members', {
    title: 'Channel Members',
    user: req.session.user
  });
});

// Settings page
router.get('/settings', (req, res) => {
  if (!req.session.userId) {
    return res.redirect('/login');
  }
  
  res.render('dashboard/settings', {
    title: 'Settings',
    user: req.session.user
  });
});

// Extension download page
router.get('/extension', (req, res) => {
  res.render('extension', {
    title: 'Download Chrome Extension',
    authenticated: !!req.session.userId,
    user: req.session.user || null
  });
});

module.exports = router;
