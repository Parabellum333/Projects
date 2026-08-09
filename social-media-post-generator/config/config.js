const path = require('path');
require('dotenv').config();

module.exports = {
  openai: {
    apiKey: process.env.OPENAI_API_KEY
  },
  server: {
    port: process.env.PORT || 3000,
    env: process.env.NODE_ENV || 'development'
  },
  database: {
    path: process.env.DATABASE_PATH || path.join(__dirname, '../database.sqlite')
  },
  session: {
    secret: process.env.SESSION_SECRET || 'default_secret_change_in_production'
  }
};
