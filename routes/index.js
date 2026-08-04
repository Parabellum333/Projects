const express = require('express');
const path = require('path');

const router = express.Router();

// Home page
router.get('/', (req, res) => {
  res.render('pages/home');
});

// Install page
router.get('/install', (req, res) => {
  const shopDomain = req.query.shop;
  res.render('pages/install', { shopDomain });
});

module.exports = router;
