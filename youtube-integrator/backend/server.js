require('dotenv').config();

const express = require('express');
const session = require('express-session');
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const helmet = require('helmet');
const cors = require('cors');
const path = require('path');

// Import routes
const pagesRouter = require('./routes/pages');
const authRouter = require('./routes/auth');
const seoRouter = require('./routes/seo');
const summaryRouter = require('./routes/summary');
const sponsorblockRouter = require('./routes/sponsorblock');
const membersRouter = require('./routes/members');
const preferencesRouter = require('./routes/preferences');
const othertubeRouter = require('./routes/othertube');
const dearrowRouter = require('./routes/dearrow');

// Import database (initializes tables)
const db = require('./models/database');

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet({
  contentSecurityPolicy: false, // Disable for development
  crossOriginEmbedderPolicy: false
}));

app.use(cors({
  origin: ['http://localhost:3000', 'chrome-extension://*'],
  credentials: true
}));

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Body parser middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'your-secret-key-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Passport configuration
passport.use(new GoogleStrategy({
    clientID: process.env.YOUTUBE_CLIENT_ID,
    clientSecret: process.env.YOUTUBE_CLIENT_SECRET,
    callbackURL: process.env.YOUTUBE_REDIRECT_URI
  },
  async (accessToken, refreshToken, profile, done) => {
    try {
      const user = {
        google_id: profile.id,
        email: profile.emails[0].value,
        displayName: profile.displayName,
        avatar_url: profile.photos[0].value,
        access_token: accessToken,
        refresh_token: refreshToken
      };
      return done(null, user);
    } catch (error) {
      return done(error, null);
    }
  }
));

passport.serializeUser((user, done) => {
  done(null, user);
});

passport.deserializeUser((user, done) => {
  done(null, user);
});

app.use(passport.initialize());
app.use(passport.session());

// Make user available in all views
app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  res.locals.authenticated = !!req.session.userId;
  next();
});

// Routes
app.use('/', pagesRouter);
app.use('/auth', authRouter);
app.use('/api/seo', seoRouter);
app.use('/api/summary', summaryRouter);
app.use('/api/sponsorblock', sponsorblockRouter);
app.use('/api/members', membersRouter);
app.use('/api/preferences', preferencesRouter);
app.use('/api/othertube', othertubeRouter);
app.use('/api/dearrow', dearrowRouter);

// Serve static files from extension directory
app.use('/extension', express.static(path.join(__dirname, '../extension')));

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Something went wrong!',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).render('404', {
    title: 'Page Not Found'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 YouTube Integrator server running on http://localhost:${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app;
