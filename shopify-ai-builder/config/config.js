require('dotenv').config();

const config = {
  shopify: {
    apiKey: process.env.SHOPIFY_API_KEY || '',
    apiSecret: process.env.SHOPIFY_API_SECRET || '',
    scopes: (process.env.SHOPIFY_SCOPES || 'read_products,write_products').split(','),
    hostName: process.env.SHOPIFY_HOST_NAME || 'localhost:3000',
    apiVersion: '2024-01'
  },
  openai: {
    apiKey: process.env.OPENAI_API_KEY || ''
  },
  session: {
    secret: process.env.SESSION_SECRET || 'default-secret-change-in-production',
    secure: process.env.NODE_ENV === 'production'
  },
  database: {
    path: process.env.DATABASE_PATH || './data/store_builder.db'
  },
  app: {
    url: process.env.APP_URL || 'http://localhost:3000',
    port: process.env.PORT || 3000
  }
};

module.exports = config;
