const express = require('express');
const path = require('path');
const config = require('./config');
const session = require('express-session');
const { ensureAuthenticated } = require('./middleware/auth');

// Import routes
const authRoutes = require('./routes/auth');
const inboxRoutes = require('./routes/inbox');
const statisticsRoutes = require('./routes/statistics');

const app = express();

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session configuration
app.use(session({
  secret: config.session.secret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: config.nodeEnv === 'production',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Make user available to all views
app.use(ensureAuthenticated);

// Routes
app.use('/auth', authRoutes);
app.use('/', inboxRoutes);
app.use('/', statisticsRoutes);

// Home page
app.get('/', (req, res) => {
  if (req.session && req.session.userId) {
    return res.redirect('/dashboard');
  }
  res.render('pages/home', {
    title: 'Email Inbox Manager',
    isAuthenticated: false
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).render('pages/error', {
    message: 'Page not found',
    title: '404 - Not Found'
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).render('pages/error', {
    message: 'Something went wrong!',
    error: config.nodeEnv === 'development' ? err.message : undefined,
    title: 'Error'
  });
});

// Start server
const PORT = config.port;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Environment: ${config.nodeEnv}`);
});

module.exports = app;
