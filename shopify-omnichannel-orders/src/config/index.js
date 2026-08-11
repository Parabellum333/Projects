require('dotenv').config();

module.exports = {
  shopify: {
    apiKey: process.env.SHOPIFY_API_KEY || '',
    apiSecret: process.env.SHOPIFY_API_SECRET || '',
    scopes: (process.env.SHOPIFY_SCOPES || 'read_orders,write_orders').split(','),
    shopUrl: process.env.SHOP_URL || '',
  },
  tiktok: {
    appKey: process.env.TIKTOK_APP_KEY || '',
    appSecret: process.env.TIKTOK_APP_SECRET || '',
    sellerId: process.env.TIKTOK_SELLER_ID || '',
  },
  amazon: {
    clientId: process.env.AMAZON_CLIENT_ID || '',
    clientSecret: process.env.AMAZON_CLIENT_SECRET || '',
    sellerId: process.env.AMAZON_SELLER_ID || '',
    region: process.env.AMAZON_REGION || 'eu',
  },
  ebay: {
    clientId: process.env.EBAY_CLIENT_ID || '',
    clientSecret: process.env.EBAY_CLIENT_SECRET || '',
    ruName: process.env.EBAY_RU_NAME || '',
    environment: process.env.EBAY_ENVIRONMENT || 'sandbox',
  },
  etsy: {
    keystring: process.env.ETSY_KEYSTRING || '',
    sharedSecret: process.env.ETSY_SHARED_SECRET || '',
  },
  app: {
    url: process.env.APP_URL || 'http://localhost:3000',
    sessionSecret: process.env.SESSION_SECRET || 'default-secret-change-me',
    nodeEnv: process.env.NODE_ENV || 'development',
    port: parseInt(process.env.PORT, 10) || 3000,
  },
  database: {
    path: process.env.DATABASE_PATH || './data/orders.db',
  },
};
