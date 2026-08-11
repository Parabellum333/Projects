const express = require('express');
const router = express.Router();
const shopify = require('../config/shopify');
const Shop = require('../models/Shop');

// Start OAuth flow
router.get('/', async (req, res) => {
  const { shop } = req.query;
  
  if (!shop) {
    return res.status(400).send('Missing shop parameter');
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
    console.error('OAuth start error:', error);
    res.status(500).send('Error starting OAuth flow');
  }
});

// OAuth callback
router.get('/callback', async (req, res) => {
  try {
    const response = await shopify.auth.callback({
      rawRequest: req,
      rawResponse: res,
    });

    const { session } = response;
    
    if (session) {
      // Save shop to database
      Shop.create(session.shop, session.accessToken);
      
      // Redirect to admin dashboard
      res.redirect(`/admin?shop=${session.shop}`);
    } else {
      res.status(400).send('No session returned');
    }
  } catch (error) {
    console.error('OAuth callback error:', error);
    res.status(500).send('OAuth callback error');
  }
});

module.exports = router;
