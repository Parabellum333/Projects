const express = require('express');
const router = express.Router();
const ShopifyAPIService = require('../services/shopifyAPIService');
const ShopService = require('../services/shopService');

// Start OAuth flow
router.get('/authorize', async (req, res) => {
  const shop = req.query.shop;
  
  if (!shop) {
    return res.status(400).json({ error: 'Missing shop parameter' });
  }

  try {
    const authUrl = ShopifyAPIService.getAuthUrl(shop);
    res.redirect(authUrl);
  } catch (error) {
    console.error('Authorization error:', error);
    res.status(500).json({ error: 'Failed to start authorization' });
  }
});

// OAuth callback
router.get('/callback', async (req, res) => {
  const { shop, code, hmac, timestamp } = req.query;

  // Verify HMAC
  if (!ShopifyAPIService.verifyRequest(req.query)) {
    return res.status(401).send('Invalid request signature');
  }

  try {
    // Get access token
    const session = await ShopifyAPIService.getOnlineAccessToken(shop, code);
    
    // Store shop in database
    const shopName = shop.replace('.myshopify.com', '');
    ShopService.createShop(shopName, shop.toLowerCase(), session.accessToken, session.scope);

    // Store session info
    req.session.shop = shop.toLowerCase();
    req.session.accessToken = session.accessToken;
    req.session.userId = session.userId;

    // Install widget script tag
    const appUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    const widgetSrc = `${appUrl}/widget/${shop}`;
    
    await ShopifyAPIService.installScriptTag(session, widgetSrc);

    // Redirect to admin dashboard
    res.redirect('/admin/dashboard');
  } catch (error) {
    console.error('Callback error:', error);
    res.status(500).render('error', { 
      message: 'Failed to complete installation',
      error: error.message 
    });
  }
});

// Logout
router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Logout error:', err);
    }
    res.redirect('/');
  });
});

// Uninstall webhook handler (called by Shopify)
router.post('/uninstall', async (req, res) => {
  const { shop_domain } = req.body;
  
  try {
    ShopService.deleteShop(shop_domain);
    res.status(200).send('OK');
  } catch (error) {
    console.error('Uninstall error:', error);
    res.status(500).send('Error processing uninstall');
  }
});

module.exports = router;
