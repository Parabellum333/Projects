const express = require('express');
const router = express.Router();
const { shopify } = require('../middleware/auth');
const shopifyService = require('../services/shopifyService');
const productService = require('../services/productService');

// Auth initiation page
router.get('/', (req, res) => {
  res.render('auth/start', { 
    shop: req.query.shop || '',
    host: req.query.host || ''
  });
});

// Begin OAuth flow
router.get('/begin', async (req, res) => {
  const { shop, host } = req.query;
  
  if (!shop) {
    return res.status(400).render('error', { 
      message: 'Please provide your shop domain (e.g., my-store.myshopify.com)' 
    });
  }

  try {
    const authUrl = await shopify.auth.begin({
      shop,
      callbackPath: '/auth/callback',
      isOnline: false,
      rawRequest: req,
      rawResponse: res,
    });

    res.redirect(authUrl);
  } catch (error) {
    console.error('Auth begin error:', error);
    res.status(500).render('error', { 
      message: 'Failed to start authentication' 
    });
  }
});

// OAuth callback
router.get('/callback', async (req, res) => {
  const { shop, code, hmac, state } = req.query;

  try {
    // Validate the request
    const valid = await shopify.auth.validateAuthCallback({
      rawRequest: req,
      rawResponse: res,
      expectedState: state,
    });

    if (!valid) {
      throw new Error('Invalid auth callback');
    }

    const session = await shopify.session.decodeSessionToken({
      rawRequest: req,
      rawResponse: res,
    });

    // Store session data
    req.session.shop = shop;
    req.session.shopifyAccessToken = session.accessToken;
    req.session.shopDomain = shop;

    // Auto-index products after installation
    try {
      const products = await shopifyService.fetchAllProducts(session);
      productService.indexProducts(products);
      
      // Install script tag for search widget
      const scriptUrl = `${process.env.HOST}/widget/search-widget.js`;
      await shopifyService.manageScriptTag(session, scriptUrl);
    } catch (indexError) {
      console.error('Initial indexing error:', indexError);
    }

    res.redirect('/admin/dashboard');
  } catch (error) {
    console.error('Auth callback error:', error);
    res.status(401).render('error', { 
      message: 'Authentication failed: ' + error.message 
    });
  }
});

// Logout
router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).render('error', { 
        message: 'Failed to logout' 
      });
    }
    res.redirect('/auth');
  });
});

module.exports = router;
