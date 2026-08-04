const { shopifyApi, LATEST_API_VERSION } = require('@shopify/shopify-api');
const crypto = require('crypto');

// Initialize Shopify API
const shopify = shopifyApi({
  apiKey: process.env.SHOPIFY_API_KEY,
  apiSecretKey: process.env.SHOPIFY_API_SECRET,
  scopes: process.env.SHOPIFY_SCOPES.split(','),
  hostName: process.env.SHOPIFY_HOST_NAME.replace(/^https?:\/\//, ''),
  apiVersion: LATEST_API_VERSION,
  isEmbeddedApp: false,
});

class ShopifyAuth {
  static beginAuth(req, res) {
    const shop = req.query.shop;
    
    if (!shop) {
      return res.status(400).send('No shop provided');
    }

    try {
      const authRoute = shopify.auth.begin({
        shop,
        callbackPath: '/auth/callback',
        isOnline: false,
        rawRequest: req,
        rawResponse: res,
      });
      
      // Redirect to Shopify auth page
      res.redirect(authRoute);
    } catch (error) {
      console.error('Error beginning auth:', error);
      res.status(500).send('Authentication error: ' + error.message);
    }
  }

  static async handleCallback(req, res) {
    const { shop, code, hmac } = req.query;

    // Verify HMAC
    const message = Object.keys(req.query)
      .filter(key => key !== 'hmac')
      .sort()
      .map(key => `${key}=${req.query[key]}`)
      .join('&');
    
    const generatedHmac = crypto
      .createHmac('sha256', process.env.SHOPIFY_API_SECRET)
      .update(message)
      .digest('hex');

    if (generatedHmac !== hmac) {
      return res.status(400).send('HMAC verification failed');
    }

    try {
      const session = await shopify.auth.callback({
        rawRequest: req,
        rawResponse: res,
      });

      // Store the access token in database
      const Shop = require('../models/shop');
      await Shop.upsert(shop, session.accessToken);

      // Create default templates for the shop
      const EmailTemplate = require('../models/email_template');
      const SMSTemplate = require('../models/sms_template');
      const savedShop = await Shop.findByDomain(shop);
      
      await EmailTemplate.createDefaultTemplates(savedShop.id);
      await SMSTemplate.createDefaultTemplates(savedShop.id);

      // Redirect to admin dashboard
      res.redirect('/admin/dashboard?shop=' + shop);
    } catch (error) {
      console.error('Error handling callback:', error);
      res.status(500).send('Authentication failed: ' + error.message);
    }
  }

  static async verifyRequest(req, res, next) {
    const shop = req.query.shop || req.body.shop || req.params.shop;
    
    if (!shop) {
      return res.redirect('/auth?shop=' + shop);
    }

    try {
      const Shop = require('../models/shop');
      const savedShop = await Shop.findByDomain(shop);

      if (!savedShop) {
        return res.redirect('/auth?shop=' + shop);
      }

      // Attach shop info to request
      req.shop = savedShop;
      next();
    } catch (error) {
      console.error('Error verifying request:', error);
      res.status(500).send('Verification failed');
    }
  }

  static getOfflineId(shopDomain) {
    return `offline_${shopDomain}`;
  }
}

module.exports = ShopifyAuth;
