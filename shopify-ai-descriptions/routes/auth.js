const express = require('express');
const router = express.Router();
const shopify = require('../middleware/shopify');
const { saveShopSession } = require('../middleware/auth');

// Start OAuth flow
router.get('/', (req, res) => {
  const shop = req.query.shop;
  
  if (!shop) {
    return res.render('auth', { error: null });
  }
  
  try {
    const authUrl = shopify.auth.begin({
      shop: shopify.utils.sanitizeShop(shop),
      callbackPath: '/auth/callback',
      isOnline: false,
    });
    
    res.redirect(authUrl);
  } catch (error) {
    console.error('Auth error:', error);
    res.render('auth', { error: 'Invalid shop domain. Please use format: my-store.myshopify.com' });
  }
});

// OAuth callback
router.get('/callback', async (req, res) => {
  try {
    const { shop, code, hmac } = req.query;
    
    // Validate HMAC
    const valid = await shopify.auth.validateRequestCallback(req.query);
    
    if (!valid.valid) {
      throw new Error('Invalid HMAC');
    }
    
    // Get access token
    const response = await shopify.auth.sessionExchange({
      sessionData: {
        shop: shop,
        state: req.query.state,
        code,
        isOnline: false,
      },
      rawRequest: req,
      rawResponse: res,
    });
    
    const session = response.session;
    
    // Save shop to database
    const shopId = saveShopSession(
      session.shop,
      session.accessToken,
      session.scope
    );
    
    // Store session info
    req.session.shop = session.shop;
    req.session.shopId = shopId;
    req.session.accessToken = session.accessToken;
    req.session.scopes = session.scope;
    
    res.redirect('/dashboard');
  } catch (error) {
    console.error('Callback error:', error);
    res.render('auth', { error: `Authentication failed: ${error.message}` });
  }
});

module.exports = router;
