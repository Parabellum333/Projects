const express = require('express');
const router = express.Router();
const shopify = require('../config/shopify');
const Shop = require('../models/Shop');
const AppSettings = require('../models/AppSettings');

/**
 * GET /auth - Start OAuth flow
 */
router.get('/', (req, res) => {
  const { shop } = req.query;
  
  if (!shop) {
    return res.render('login', { error: null });
  }

  // Generate auth URL
  const authUrl = shopify.auth.begin({
    scope: shopify.config.scopes,
    redirectPath: '/auth/callback',
    shop,
    isOnline: false,
  });

  res.redirect(authUrl);
});

/**
 * GET /auth/callback - OAuth callback
 */
router.get('/callback', async (req, res) => {
  try {
    const { shop, code, state } = req.query;
    
    // Exchange code for access token
    const session = await shopify.auth.callback({
      rawRequest: req,
      rawResponse: res,
    });

    const { accessToken, scope, shop: shopDomain } = session;

    // Save or update shop in database
    const shopRecord = Shop.createOrUpdate(
      shopDomain.replace('.myshopify.com', ''),
      accessToken,
      scope.join(','),
      shopDomain
    );

    // Create default app settings
    AppSettings.createOrUpdate(shopRecord.id, {});

    // Redirect to admin dashboard
    res.redirect(`/admin?shop=${shopDomain.replace('.myshopify.com', '')}`);
  } catch (error) {
    console.error('OAuth callback error:', error);
    res.render('login', { error: 'Authentication failed. Please try again.' });
  }
});

/**
 * GET /auth/uninstall - Handle app uninstallation
 */
router.get('/uninstall', async (req, res) => {
  const { shop } = req.query;
  
  if (shop) {
    try {
      Shop.delete(shop.replace('.myshopify.com', ''));
      console.log(`Shop ${shop} uninstalled the app`);
    } catch (error) {
      console.error('Error handling uninstall:', error);
    }
  }
  
  res.status(200).send('OK');
});

module.exports = router;
