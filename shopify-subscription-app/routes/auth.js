const express = require('express');
const router = express.Router();
const shopify = require('../config/shopify');
const ShopModel = require('../models/Shop');

// Login page - redirect to Shopify OAuth
router.get('/login', (req, res) => {
  const { shop } = req.query;
  
  if (!shop) {
    return res.render('admin/login', { error: null });
  }

  // Start OAuth flow
  const authUrl = shopify.auth.begin({
    shop: shopify.utils.sanitizeShop(shop),
    callbackPath: '/auth/callback',
    isOnline: false,
  });

  res.redirect(authUrl);
});

// OAuth callback
router.get('/callback', async (req, res) => {
  const { shop, code, hmac } = req.query;

  try {
    // Verify the request is from Shopify
    const validRequest = await shopify.auth.validateAuthCallback({
      rawRequest: req,
      rawResponse: res,
      guidedTemplatePath: '/views/admin/index.ejs'
    });

    const session = validRequest.session;
    
    // Save shop to database
    await ShopModel.save({
      shop_domain: session.shop,
      access_token: session.accessToken,
      scope: session.scope,
    });

    // Store session info
    req.session.shopify = {
      shop: session.shop,
      accessToken: session.accessToken,
    };

    res.redirect('/admin/dashboard');
  } catch (error) {
    console.error('OAuth error:', error);
    res.status(500).send('Authentication failed: ' + error.message);
  }
});

// Logout
router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Logout error:', err);
    }
    res.redirect('/auth/login');
  });
});

module.exports = router;
