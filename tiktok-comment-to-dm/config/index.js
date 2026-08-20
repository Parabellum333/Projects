require('dotenv').config();

module.exports = {
  tiktok: {
    clientKey: process.env.TIKTOK_CLIENT_KEY,
    clientSecret: process.env.TIKTOK_CLIENT_SECRET,
    accessToken: process.env.TIKTOK_ACCESS_TOKEN,
  },
  server: {
    port: process.env.PORT || 3000,
    nodeEnv: process.env.NODE_ENV || 'development',
  },
  bot: {
    videoId: process.env.VIDEO_ID,
    keywords: (process.env.KEYWORDS || 'vrei,preț').split(',').map(k => k.trim()),
    dmMessage: process.env.DM_MESSAGE || 'Salut {username}! Mulțumim pentru interes. Uite oferta noastră: {link}',
    dmLink: process.env.DM_LINK || 'https://example.com',
  },
  rateLimit: {
    dmRateLimit: parseInt(process.env.DM_RATE_LIMIT) || 5,
    rateLimitPeriod: parseInt(process.env.RATE_LIMIT_PERIOD) || 3600000,
  },
  database: {
    path: process.env.DATABASE_PATH || './data/leads.db',
  },
};
