const express = require('express');
const router = express.Router();
const shopifyService = require('../services/ShopifyService');

// GET /auth - Start OAuth flow
router.get('/auth', (req, res) => {
  const { shop } = req.query;
  
  if (!shop) {
    return res.render('auth', { 
      title: 'Connect to Shopify',
      error: null,
      shop: null
    });
  }
  
  try {
    const shopDomain = shop.replace('.myshopify.com', '') + '.myshopify.com';
    const authUrl = shopifyService.buildAuthUrl(shopDomain, '/auth/callback');
    
    req.session.shop = shopDomain;
    res.redirect(authUrl);
  } catch (error) {
    console.error('Auth error:', error);
    res.render('auth', { 
      title: 'Connect to Shopify',
      error: 'Failed to start authentication',
      shop: null
    });
  }
});

// GET /auth/callback - OAuth callback
router.get('/auth/callback', async (req, res) => {
  try {
    const session = await shopifyService.authCallback(req.query, JSON.stringify(req.query));
    
    await shopifyService.saveSession(session);
    
    req.session.shop = session.shop;
    req.session.accessToken = session.accessToken;
    
    res.redirect('/admin/dashboard');
  } catch (error) {
    console.error('Auth callback error:', error);
    res.render('auth', { 
      title: 'Connect to Shopify',
      error: 'Authentication failed. Please try again.',
      shop: req.session.shop
    });
  }
});

// POST /auth/logout - Logout
router.post('/auth/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/auth');
});

module.exports = router;
