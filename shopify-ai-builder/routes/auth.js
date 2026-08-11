const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const { shopifyApi } = require('@shopify/shopify-api');
const Store = require('../models/Store');
const ShopifyService = require('../services/ShopifyService');
const config = require('../config/config');

// Login page - redirect to Shopify OAuth
router.get('/login', (req, res) => {
  const shop = req.query.shop;
  
  if (!shop) {
    return res.render('auth/login', { error: null });
  }

  // Validate shop domain
  const shopDomain = shop.replace(/\.myshopify\.com$/, '') + '.myshopify.com';
  
  // Generate state parameter for CSRF protection
  const state = crypto.randomBytes(16).toString('hex');
  req.session.shopifyState = state;

  // Build OAuth URL
  const authUrl = shopifyApi.auth.getAuthUrl({
    shop: shopDomain,
    scopes: config.shopify.scopes,
    callbackPath: '/auth/callback',
    state
  });

  res.redirect(authUrl);
});

// OAuth callback
router.get('/callback', async (req, res) => {
  try {
    const { shop, code, state, hmac } = req.query;

    // Verify HMAC
    const message = Object.keys(req.query)
      .filter(key => key !== 'hmac')
      .sort()
      .map(key => `${key}=${req.query[key]}`)
      .join('&');
    
    const generatedHmac = crypto
      .createHmac('sha256', config.shopify.apiSecret)
      .update(message)
      .digest('hex');

    if (generatedHmac !== hmac) {
      throw new Error('HMAC verification failed');
    }

    // Verify state
    if (state !== req.session.shopifyState) {
      throw new Error('State mismatch - possible CSRF attack');
    }

    // Exchange code for access token
    const response = await fetch(`https://${shop}/admin/oauth/access_token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        client_id: config.shopify.apiKey,
        client_secret: config.shopify.apiSecret,
        code
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to get access token');
    }

    const data = await response.json();
    const accessToken = data.access_token;

    // Get store info
    const shopifyService = new ShopifyService(accessToken, shop);
    const storeInfo = await shopifyService.getStoreInfo();

    // Check if store exists in our database
    let store = Store.getByShopifyName(shop);
    
    if (!store) {
      // Create new store record
      store = Store.create(shop, 'pending', storeInfo.email);
    }

    // Update with access token
    Store.updateAccessToken(store.id, accessToken, shop);

    // Store in session
    req.session.shopifyAccessToken = accessToken;
    req.session.shopifyDomain = shop;
    req.session.shopifyStoreId = store.id;
    req.session.store = Store.getById(store.id);

    // Redirect to dashboard
    res.redirect('/dashboard');
  } catch (error) {
    console.error('OAuth error:', error.message);
    res.render('auth/login', { error: `Authentication failed: ${error.message}` });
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
