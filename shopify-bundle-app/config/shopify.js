const { shopifyApi, LATEST_API_VERSION } = require('@shopify/shopify-api');
require('dotenv').config();

// Only initialize if we have credentials
let shopify;
if (process.env.SHOPIFY_API_KEY && process.env.SHOPIFY_API_SECRET) {
  shopify = shopifyApi({
    apiKey: process.env.SHOPIFY_API_KEY,
    apiSecretKey: process.env.SHOPIFY_API_SECRET,
    scopes: (process.env.SHOPIFY_SCOPES || 'read_products,write_products').split(','),
    hostName: (process.env.APP_URL || 'http://localhost:3000').replace(/^https?:\/\//, ''),
    apiVersion: LATEST_API_VERSION,
    isEmbeddedApp: false,
  });
} else {
  // Create a mock object for development without credentials
  console.log('⚠️  Shopify API credentials not set. Running in demo mode.');
  shopify = {
    utils: {
      validateShopDomain: () => true,
    },
    auth: {
      begin: () => '/auth/callback',
      callback: async () => ({ valid: true, session: { shop: 'demo.myshopify.com', accessToken: 'demo', scope: '' } }),
    },
    session: {
      offline: async () => ({ shop: 'demo.myshopify.com', accessToken: 'demo' }),
      online: async () => ({ shop: 'demo.myshopify.com', accessToken: 'demo' }),
    },
    rest: {},
  };
}

module.exports = shopify;
