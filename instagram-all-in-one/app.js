require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const { initializeDatabase } = require('./config/database');
const dmAutomationBot = require('./bots/dm-automation-bot');
const welcomeFlowBot = require('./bots/welcome-flow-bot');

// Import routes
const indexRoutes = require('./routes/index');
const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
const postsRoutes = require('./routes/posts');
const leadsRoutes = require('./routes/leads');
const analyticsRoutes = require('./routes/analytics');
const templatesRoutes = require('./routes/templates');
const hashtagsRoutes = require('./routes/hashtags');
const reelsRoutes = require('./routes/reels');
const settingsRoutes = require('./routes/settings');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize database
initializeDatabase();

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'default-secret-change-in-production',
  name: process.env.SESSION_NAME || 'ig_session',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Make user available in all views
app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  res.locals.success = req.flash('success');
  res.locals.error = req.flash('error');
  next();
});

// Routes
app.use('/', indexRoutes);
app.use('/auth', authRoutes);
app.use('/dashboard', dashboardRoutes);
app.use('/posts', postsRoutes);
app.use('/leads', leadsRoutes);
app.use('/analytics', analyticsRoutes);
app.use('/templates', templatesRoutes);
app.use('/hashtags', hashtagsRoutes);
app.use('/reels', reelsRoutes);
app.use('/settings', settingsRoutes);

// Start bots
setTimeout(() => {
  dmAutomationBot.start();
  welcomeFlowBot.start();
}, 5000);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).render('pages/error', { 
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err : {}
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).render('pages/404', { message: 'Page not found' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Instagram All-in-One Server running on port ${PORT}`);
  console.log(`📊 Dashboard: http://localhost:${PORT}/dashboard`);
  console.log(`🤖 DM Automation Bot: Running`);
  console.log(`👋 Welcome Flow Bot: Running`);
});

module.exports = app;
