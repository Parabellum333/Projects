const express = require('express');
const router = express.Router();
const Store = require('../models/Store');
const Product = require('../models/Product');

// Home page with niche selection
router.get('/', (req, res) => {
  if (req.session && req.session.shopifyAccessToken) {
    return res.redirect('/dashboard');
  }
  
  const popularNiches = [
    { id: 'pet-accessories', name: 'Pet Accessories', icon: '🐾' },
    { id: 'fitness', name: 'Fitness & Sports', icon: '💪' },
    { id: 'home-decor', name: 'Home Decor', icon: '🏠' },
    { id: 'beauty', name: 'Beauty & Cosmetics', icon: '💄' },
    { id: 'tech-gadgets', name: 'Tech Gadgets', icon: '📱' },
    { id: 'fashion', name: 'Fashion & Apparel', icon: '👗' },
    { id: 'kitchen', name: 'Kitchen & Dining', icon: '🍳' },
    { id: 'outdoor', name: 'Outdoor & Garden', icon: '🌿' },
    { id: 'baby-kids', name: 'Baby & Kids', icon: '👶' },
    { id: 'jewelry', name: 'Jewelry & Watches', icon: '💎' }
  ];
  
  res.render('index', {
    popularNiches,
    title: 'AI Store Builder',
    error: null
  });
});

// Initialize store with shop domain
router.post('/initialize', (req, res) => {
  const { shop, niche } = req.body;
  
  if (!shop || !niche) {
    return res.render('index', {
      popularNiches: [],
      error: 'Shop domain and niche are required',
      title: 'AI Store Builder'
    });
  }
  
  // Store niche in session for later use
  req.session.selectedNiche = niche;
  
  // Redirect to auth with shop and preserve niche
  res.redirect(`/auth/login?shop=${encodeURIComponent(shop)}`);
});

module.exports = router;
