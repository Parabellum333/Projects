const express = require('express');
const router = express.Router();
const shopify = require('../config/shopify');
const db = require('../config/database');

// Shopify OAuth callback
router.get('/auth/shopify/callback', async (req, res) => {
  try {
    const { shop, code, hmac, timestamp } = req.query;
    
    // Verify HMAC
    const valid = await shopify.auth.validateAuthCallback({
      rawRequest: req,
      rawResponse: res,
    });

    if (!valid) {
      return res.status(401).send('Invalid request');
    }

    const session = await shopify.auth.session.fromQueryString(req.originalUrl.split('?')[1]);
    
    if (!session || !session.accessToken) {
      throw new Error('No access token found');
    }

    // Save or update shop in database
    const existingShop = db.prepare('SELECT * FROM shops WHERE shop_domain = ?').get(shop);
    
    if (existingShop) {
      db.prepare(`
        UPDATE shops 
        SET access_token = ?, updated_at = CURRENT_TIMESTAMP 
        WHERE shop_domain = ?
      `).run(session.accessToken, shop);
    } else {
      db.prepare(`
        INSERT INTO shops (shop_domain, access_token)
        VALUES (?, ?)
      `).run(shop, session.accessToken);
    }

    // Redirect to dashboard
    res.redirect(`/dashboard?shop=${shop}`);
  } catch (error) {
    console.error('OAuth callback error:', error);
    res.status(500).send('Authentication failed: ' + error.message);
  }
});

// Install app
router.get('/auth/shopify/install', async (req, res) => {
  try {
    const { shop } = req.query;
    
    if (!shop) {
      return res.status(400).send('Shop parameter is required');
    }

    const authUrl = await shopify.auth.begin({
      shop,
      callbackPath: '/auth/shopify/callback',
      isOnline: false,
    });

    res.redirect(authUrl);
  } catch (error) {
    console.error('Install error:', error);
    res.status(500).send('Installation failed: ' + error.message);
  }
});

// Check if shop is installed
router.get('/auth/status/:shop', (req, res) => {
  try {
    const { shop } = req.params;
    const existingShop = db.prepare('SELECT * FROM shops WHERE shop_domain = ?').get(shop);
    
    res.json({
      installed: !!existingShop,
      shop: shop
    });
  } catch (error) {
    console.error('Status check error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
