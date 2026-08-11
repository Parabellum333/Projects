const express = require('express');
const router = express.Router();
const shopify = require('../config/shopify');
const Shop = require('../models/Shop');

// Start OAuth flow
router.get('/', (req, res) => {
  const shop = req.query.shop;
  
  if (!shop) {
    return res.status(400).send('Missing shop parameter');
  }
  
  // Redirect to Shopify OAuth
  res.redirect(shopify.auth.begin({
    shop: shopify.utils.sanitizeShop(shop),
    callbackPath: '/auth/callback',
    isOnline: false,
  }));
});

// OAuth callback
router.get('/callback', async (req, res) => {
  try {
    const { shop, code, hmac } = req.query;
    
    // Verify HMAC
    const isValid = await shopify.auth.validateAuthCallback(req, res, {
      query: Object.entries(req.query).reduce((acc, [key, value]) => {
        acc[key] = value;
        return acc;
      }, {})
    });
    
    if (!isValid) {
      throw new Error('Invalid OAuth callback');
    }
    
    const session = await shopify.session.getCurrentId({
      isOnline: false,
      rawRequest: req,
      rawResponse: res,
    });
    
    // Store shop and access token
    Shop.upsert(shop, session.accessToken, session.scope);
    
    // Redirect to dashboard
    res.redirect('/dashboard');
  } catch (error) {
    console.error('OAuth error:', error);
    res.status(500).send(`Authentication failed: ${error.message}`);
  }
});

module.exports = router;
