const express = require('express');
const router = express.Router();

// Home page
router.get('/', (req, res) => {
  res.render('index', {
    title: 'Ad Campaign Audit Tool',
    description: 'Analyze and optimize your Google Ads and Meta Ads campaigns'
  });
});

// About page
router.get('/about', (req, res) => {
  res.render('about', {
    title: 'About - Ad Campaign Audit'
  });
});

module.exports = router;
