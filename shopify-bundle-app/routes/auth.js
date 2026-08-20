const express = require('express');
const router = express.Router();
const shopify = require('../config/shopify');
const Shop = require('../models/Shop');
const { installScriptTagForShop } = require('../services/shopifyService');

// Start OAuth flow
router.get('/', async (req, res) => {
  const { shop } = req.query;
  
  if (!shop) {
    return res.status(400).send('No shop domain provided');
  }

  // Validate shop domain
  if (!shopify.utils.validateShopDomain(shop)) {
    return res.status(400).send('Invalid shop domain');
  }

  // Generate auth URL
  const authUrl = shopify.auth.begin({
    shop,
    callbackPath: '/auth/callback',
    isOnline: false,
  });

  res.redirect(authUrl);
});

// OAuth callback
router.get('/callback', async (req, res) => {
  const { shop, code, hmac } = req.query;

  try {
    // Verify HMAC
    const valid = await shopify.auth.callback({
      rawRequest: req,
      rawResponse: res,
    });

    if (!valid.valid) {
      return res.status(401).send('Invalid HMAC');
    }

    const session = valid.session;
    const shopDomain = session.shop;
    const accessToken = session.accessToken;
    const scope = session.scope;

    // Save or update shop in database
    const savedShop = Shop.createOrUpdate(shopDomain, accessToken, scope);

    // Store shop info in session
    req.session.shop = shopDomain;
    req.session.userId = savedShop.id;

    // Install script tag automatically
    try {
      await installScriptTagForShop(shopDomain);
    } catch (error) {
      console.error('Failed to install script tag:', error.message);
      // Continue anyway - admin can install manually later
    }

    // Redirect to admin dashboard
    res.redirect('/admin/dashboard');
  } catch (error) {
    console.error('OAuth callback error:', error);
    res.status(500).send(`Authentication error: ${error.message}`);
  }
});

module.exports = router;
