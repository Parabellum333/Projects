require('dotenv').config();

module.exports = {
  shopify: {
    apiKey: process.env.SHOPIFY_API_KEY,
    apiSecret: process.env.SHOPIFY_API_SECRET,
    scopes: process.env.SHOPIFY_SCOPES.split(','),
    host: process.env.HOST,
  },
  app: {
    port: parseInt(process.env.PORT) || 3000,
    sessionSecret: process.env.SESSION_SECRET || 'default_secret_change_me',
  },
  database: {
    path: process.env.DATABASE_PATH || './data/search_index.db',
  },
};
