const express = require('express');
const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);
const passport = require('passport');
const OAuth2Strategy = require('passport-oauth2').Strategy;
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const path = require('path');
const config = require('./config');
const db = require('./models/database');

// Import routes
const authRoutes = require('./routes/auth');
const shopRoutes = require('./routes/shop');
const botRoutes = require('./routes/bot');
const videoRoutes = require('./routes/video');
const liveRoutes = require('./routes/live');
const adSpyRoutes = require('./routes/adspy');
const schedulerRoutes = require('./routes/scheduler');
const dmRoutes = require('./routes/dm-automation');
const affiliateRoutes = require('./routes/affiliate');
const trendRoutes = require('./routes/trends');
const followerRoutes = require('./routes/followers');
const dashboardRoutes = require('./routes/dashboard');

const app = express();

// Security middleware
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));

app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxRequests,
  message: 'Too many requests from this IP, please try again later.'
});
app.use('/api/', limiter);

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files
app.use(express.static(path.join(__dirname, '../frontend/public')));

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../frontend/views'));

// Session configuration
app.use(session({
  store: new SQLiteStore({
    db: 'sessions.db',
    dir: path.join(__dirname, 'data')
  }),
  secret: config.session.secret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: config.server.env === 'production',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Passport initialization
app.use(passport.initialize());
app.use(passport.session());

// Passport TikTok OAuth strategy
passport.use('tiktok', new OAuth2Strategy({
  authorizationURL: config.tiktok.authUrl,
  tokenURL: config.tiktok.tokenUrl,
  clientID: config.tiktok.clientKey,
  clientSecret: config.tiktok.clientSecret,
  callbackURL: config.tiktok.redirectUri,
  scope: config.tiktok.scopes.join(' ')
}, async (accessToken, refreshToken, params, profile, done) => {
  try {
    // Fetch user info from TikTok API
    const axios = require('axios');
    const response = await axios.get(`${config.tiktok.baseUrl}/user/info/`, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });

    const userData = response.data.data;

    // Save or update user in database
    const userDb = db.getDb();
    const existingUser = userDb.prepare(
      'SELECT * FROM users WHERE tiktok_user_id = ?'
    ).get(userData.open_id);

    if (existingUser) {
      userDb.prepare(`
        UPDATE users 
        SET access_token = ?, refresh_token = ?, token_expires_at = ?, 
            username = ?, display_name = ?, avatar_url = ?, updated_at = CURRENT_TIMESTAMP
        WHERE tiktok_user_id = ?
      `).run(
        accessToken,
        refreshToken || params.refresh_token,
        Math.floor(Date.now() / 1000) + params.expires_in,
        userData.display_name,
        userData.display_name,
        userData.avatar.large || userData.avatar.medium || userData.avatar.small,
        userData.open_id
      );
      return done(null, { ...existingUser, accessToken });
    } else {
      const result = userDb.prepare(`
        INSERT INTO users (tiktok_user_id, username, display_name, avatar_url, 
                          access_token, refresh_token, token_expires_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        userData.open_id,
        userData.unique_id || userData.display_name,
        userData.display_name,
        userData.avatar.large || userData.avatar.medium || userData.avatar.small,
        accessToken,
        refreshToken || params.refresh_token,
        Math.floor(Date.now() / 1000) + params.expires_in
      );

      const newUser = userDb.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
      return done(null, { ...newUser, accessToken });
    }
  } catch (error) {
    console.error('OAuth error:', error);
    return done(error);
  }
}));

passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser((id, done) => {
  const userDb = db.getDb();
  const user = userDb.prepare('SELECT * FROM users WHERE id = ?').get(id);
  done(null, user);
});

// Authentication check middleware
const isAuthenticated = (req, res, next) => {
  if (req.isAuthenticated()) {
    return next();
  }
  res.redirect('/auth/tiktok');
};

// Make user available in views
app.use((req, res, next) => {
  res.locals.user = req.user || null;
  next();
});

// Routes
app.use('/auth', authRoutes);
app.use('/api/shop', isAuthenticated, shopRoutes);
app.use('/api/bot', isAuthenticated, botRoutes);
app.use('/api/video', isAuthenticated, videoRoutes);
app.use('/api/live', isAuthenticated, liveRoutes);
app.use('/api/adspy', isAuthenticated, adSpyRoutes);
app.use('/api/scheduler', isAuthenticated, schedulerRoutes);
app.use('/api/dm', isAuthenticated, dmRoutes);
app.use('/api/affiliate', isAuthenticated, affiliateRoutes);
app.use('/api/trends', isAuthenticated, trendRoutes);
app.use('/api/followers', isAuthenticated, followerRoutes);
app.use('/dashboard', isAuthenticated, dashboardRoutes);

// Home route
app.get('/', (req, res) => {
  if (req.isAuthenticated()) {
    res.redirect('/dashboard');
  } else {
    res.render('home', { title: 'TikTok All-in-One Platform' });
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).render('404', { title: 'Page Not Found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).render('error', { 
    title: 'Error',
    message: config.server.env === 'development' ? err.message : 'Something went wrong!'
  });
});

module.exports = app;
