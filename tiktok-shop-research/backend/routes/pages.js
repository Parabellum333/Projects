const express = require('express');
const router = express.Router();

// Home page
router.get('/', (req, res) => {
  res.render('index', { 
    title: 'TikTok Shop Research',
    currentPage: 'home'
  });
});

// Dashboard page
router.get('/dashboard', (req, res) => {
  res.render('dashboard', { 
    title: 'Dashboard - TikTok Shop Research',
    currentPage: 'dashboard'
  });
});

// Search page
router.get('/search', (req, res) => {
  res.render('search', { 
    title: 'Product Search - TikTok Shop Research',
    currentPage: 'search'
  });
});

// Trending products page
router.get('/trending', (req, res) => {
  res.render('trending', { 
    title: 'Trending Products - TikTok Shop Research',
    currentPage: 'trending'
  });
});

// Product details page
router.get('/product/:id', (req, res) => {
  res.render('product-detail', { 
    title: 'Product Details - TikTok Shop Research',
    currentPage: 'products',
    productId: req.params.id
  });
});

// Competitor analysis page
router.get('/competitors/:id', (req, res) => {
  res.render('competitors', { 
    title: 'Competitor Analysis - TikTok Shop Research',
    currentPage: 'analysis',
    productId: req.params.id
  });
});

// Saved products page
router.get('/saved', (req, res) => {
  res.render('saved', { 
    title: 'Saved Products - TikTok Shop Research',
    currentPage: 'saved'
  });
});

// History page
router.get('/history', (req, res) => {
  res.render('history', { 
    title: 'Search History - TikTok Shop Research',
    currentPage: 'history'
  });
});

module.exports = router;
