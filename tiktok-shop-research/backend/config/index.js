require('dotenv').config();

module.exports = {
  tiktok: {
    appKey: process.env.TIKTOK_APP_KEY || '',
    appSecret: process.env.TIKTOK_APP_SECRET || '',
    accessToken: process.env.TIKTOK_ACCESS_TOKEN || '',
    baseUrl: 'https://open-api.tiktokglobalshop.com',
    apiVersion: '202309'
  },
  server: {
    port: process.env.PORT || 3000,
    env: process.env.NODE_ENV || 'development'
  },
  session: {
    secret: process.env.SESSION_SECRET || 'default_secret_change_in_production'
  },
  database: {
    path: process.env.DATABASE_PATH || './backend/data/tiktok_shop.db'
  }
};
