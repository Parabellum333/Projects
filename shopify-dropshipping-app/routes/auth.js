const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const axios = require('axios');
const querystring = require('querystring');

module.exports = function(db, authMiddleware) {
  // Initiate OAuth flow
  router.get('/', (req, res) => {
    const shop = req.query.shop;
    
    if (!shop) {
      return res.render('auth/install', { error: 'Shop parameter is required' });
    }

    const apiKey = process.env.SHOPIFY_API_KEY;
    const scopes = process.env.SHOPIFY_SCOPES || 'read_products,write_products,read_inventory,write_inventory';
    const redirectUri = `${process.env.APP_URL}/auth/callback`;
    
    const state = crypto.randomBytes(16).toString('hex');
    req.session.nonce = state;

    const authUrl = `https://${shop}/admin/oauth/authorize?` + querystring.stringify({
      client_id: apiKey,
      scope: scopes,
      redirect_uri: redirectUri,
      state: state
    });

    res.redirect(authUrl);
  });

  // OAuth callback
  router.get('/callback', async (req, res) => {
    try {
      const { shop, code, state, hmac, timestamp } = req.query;

      // Verify HMAC
      const secret = process.env.SHOPIFY_API_SECRET;
      const sortedQuery = Object.keys(req.query)
        .filter(key => key !== 'hmac' && key !== 'signature')
        .sort()
        .map(key => `${key}=${req.query[key]}`)
        .join('&');

      const generatedHmac = crypto
        .createHmac('sha256', secret)
        .update(sortedQuery)
        .digest('hex');

      if (generatedHmac !== hmac) {
        return res.status(401).send('Invalid HMAC verification');
      }

      // Exchange code for access token
      const tokenResponse = await axios.post(
        `https://${shop}/admin/oauth/access_token`,
        {
          client_id: process.env.SHOPIFY_API_KEY,
          client_secret: process.env.SHOPIFY_API_SECRET,
          code: code
        },
        {
          headers: { 'Content-Type': 'application/json' }
        }
      );

      const { access_token, scope } = tokenResponse.data;

      // Save shop to database
      db.saveShop(shop, access_token, scope);

      // Store in session
      req.session.shop = shop;

      // Redirect to dashboard
      res.redirect('/dashboard');
    } catch (error) {
      console.error('OAuth error:', error.response?.data || error.message);
      res.render('auth/install', { 
        error: 'Authentication failed. Please try again.',
        shop: req.query.shop 
      });
    }
  });

  // Logout
  router.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/auth');
  });

  return router;
};
