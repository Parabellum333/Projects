const express = require('express');
const router = express.Router();
const ShopifyService = require('../services/ShopifyService');
const Shop = require('../models/Shop');

// Initiate OAuth flow
router.get('/shopify', (req, res) => {
  const shopDomain = req.query.shop;
  
  if (!shopDomain) {
    return res.status(400).json({ error: 'Missing shop parameter' });
  }

  const authUrl = ShopifyService.generateAuthURL(shopDomain);
  res.redirect(authUrl);
});

// OAuth callback
router.get('/shopify/callback', async (req, res) => {
  try {
    const { code, shop, state } = req.query;

    if (!code || !shop) {
      return res.status(400).json({ error: 'Missing code or shop parameter' });
    }

    // Get access token
    const accessToken = await ShopifyService.getAccessToken(code, shop);

    // Initialize shop in database
    const shopId = await ShopifyService.initializeShop(shop, accessToken);

    // Store shop info in session
    req.session.shopId = shopId;
    req.session.shopDomain = shop;

    // Redirect to admin dashboard
    res.redirect('/admin/dashboard');
  } catch (error) {
    console.error('OAuth callback error:', error);
    res.status(500).render('pages/error', {
      message: 'Authentication failed',
      error: error.message
    });
  }
});

// Logout
router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Logout error:', err);
    }
    res.redirect('/');
  });
});

// Check if shop is installed
router.get('/check-installation', async (req, res) => {
  try {
    const shops = await Shop.getAll();
    res.json({ 
      installed: shops.length > 0,
      shopCount: shops.length 
    });
  } catch (error) {
    res.json({ installed: false, error: error.message });
  }
});

module.exports = router;
