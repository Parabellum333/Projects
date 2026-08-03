const shopify = require('../config/shopify');
const Shop = require('../models/Shop');
const AppSettings = require('../models/AppSettings');

/**
 * Verify that the request comes from an authenticated Shopify shop
 */
async function verifyShop(req, res, next) {
  const shopDomain = req.query.shop || req.body.shop || req.params.shop;
  
  if (!shopDomain) {
    return res.status(400).json({ error: 'Missing shop parameter' });
  }

  const shopRecord = Shop.findByDomain(shopDomain);
  
  if (!shopRecord) {
    return res.redirect(`/auth?shop=${shopDomain}`);
  }

  req.shop = shopRecord;
  next();
}

/**
 * Verify Shopify OAuth session for admin routes
 */
async function verifyAuth(req, res, next) {
  const shopDomain = req.query.shop || req.body.shop;
  
  if (!shopDomain) {
    return res.redirect('/auth');
  }

  const shopRecord = Shop.findByDomain(shopDomain);
  
  if (!shopRecord) {
    return res.redirect(`/auth?shop=${shopDomain}`);
  }

  // Verify access token is still valid by making a simple API call
  try {
    const session = await shopify.session.fromSession({
      id: shopDomain,
      state: '',
      isOnline: false,
      scope: shopRecord.scope,
      expires: undefined,
      accessToken: shopRecord.access_token,
    });

    const client = new shopify.clients.Rest({ session });
    await client.get({ path: 'shop' });
    
    req.shop = shopRecord;
    req.session = session;
    next();
  } catch (error) {
    console.error('Auth verification failed:', error.message);
    return res.redirect(`/auth?shop=${shopDomain}`);
  }
}

/**
 * Middleware to load app settings for the current shop
 */
function loadAppSettings(req, res, next) {
  if (req.shop && req.shop.id) {
    req.appSettings = AppSettings.findByShopId(req.shop.id) || AppSettings.getDefaults();
  } else {
    req.appSettings = AppSettings.getDefaults();
  }
  next();
}

module.exports = {
  verifyShop,
  verifyAuth,
  loadAppSettings,
};
