const express = require('express');
const router = express.Router();
const shopify = require('../config/shopify');
const Shop = require('../models/Shop');
const Setting = require('../models/Setting');
const ShopifyService = require('../services/ShopifyService');

// Start OAuth flow
router.get('/', (req, res) => {
  const shop = req.query.shop;
  
  if (!shop) {
    return res.render('install', { error: 'Te rog să introduci domeniul magazinului tău Shopify' });
  }

  // Validate shop domain
  if (!shop.match(/^[a-zA-Z0-9][a-zA-Z0-9\-]*\.myshopify\.com$/)) {
    return res.render('install', { error: 'Domeniu Shopify invalid. Formatul corect este: nume-magazin.myshopify.com' });
  }

  const redirectUrl = shopify.auth.begin({
    shop,
    callbackPath: '/auth/callback',
    isOnline: false,
    rawRequest: req,
    rawResponse: res,
  });

  res.redirect(redirectUrl);
});

// OAuth callback
router.get('/callback', async (req, res) => {
  try {
    const { shop, code, state } = req.query;

    if (!shop || !code) {
      return res.status(400).send('Parametrii de autentificare lipsesc');
    }

    // Get session from callback
    const session = await shopify.auth.callback({
      rawRequest: req,
      rawResponse: res,
    });

    if (!session || !session.accessToken) {
      throw new Error('Nu s-a putut obține token-ul de acces');
    }

    // Store shop and access token in database
    const shopData = {
      domain: session.shop,
      name: session.shop.replace('.myshopify.com', ''),
      scope: session.scope,
    };

    const savedShop = Shop.createOrUpdate(shopData, session.accessToken);

    if (!savedShop) {
      throw new Error('Eroare la salvarea magazinului');
    }

    // Create default settings for this shop
    Setting.createDefault(savedShop.id);

    // Sync recent orders
    await ShopifyService.syncOrdersToCache(savedShop.id, session);

    // Redirect to dashboard
    res.redirect(`/dashboard?shop=${session.shop}`);
  } catch (error) {
    console.error('OAuth callback error:', error);
    res.status(500).render('install', { 
      error: `Eroare la autentificare: ${error.message}` 
    });
  }
});

module.exports = router;
