require('dotenv').config();

module.exports = {
  tiktok: {
    clientKey: process.env.TIKTOK_CLIENT_KEY,
    clientSecret: process.env.TIKTOK_CLIENT_SECRET,
    redirectUri: process.env.TIKTOK_REDIRECT_URI,
    authUrl: 'https://www.tiktok.com/v2/auth/authorize',
    tokenUrl: 'https://open.tiktokapis.com/v2/oauth/token/',
    baseUrl: 'https://open.tiktokapis.com/v2',
    scopes: [
      'user.info.basic',
      'video.list',
      'video.upload',
      'shop.product',
      'shop.order',
      'analytics.live',
      'analytics.video'
    ]
  },
  openai: {
    apiKey: process.env.OPENAI_API_KEY,
    model: 'gpt-4-turbo-preview'
  },
  database: {
    path: process.env.DATABASE_PATH || './backend/data/tiktok.db'
  },
  session: {
    secret: process.env.SESSION_SECRET || 'default-secret-change-in-production'
  },
  server: {
    port: parseInt(process.env.PORT) || 3000,
    env: process.env.NODE_ENV || 'development'
  },
  ffmpeg: {
    path: process.env.FFMPEG_PATH || 'ffmpeg'
  },
  puppeteer: {
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
    headless: process.env.NODE_ENV === 'production' ? true : 'new'
  },
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100
  },
  bot: {
    delayMin: parseInt(process.env.BOT_DELAY_MIN) || 1000,
    delayMax: parseInt(process.env.BOT_DELAY_MAX) || 5000,
    maxLikesPerHour: parseInt(process.env.BOT_MAX_LIKES_PER_HOUR) || 60,
    maxCommentsPerHour: parseInt(process.env.BOT_MAX_COMMENTS_PER_HOUR) || 30
  },
  trendMonitoring: {
    checkInterval: parseInt(process.env.TREND_CHECK_INTERVAL_MS) || 5 * 60 * 1000
  },
  adSpy: {
    collectionLimit: parseInt(process.env.AD_SPY_COLLECTION_LIMIT) || 100
  }
};
