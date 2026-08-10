require('dotenv').config();
const express = require('express');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize database
require('./database/init');

// Import routes
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const customerRoutes = require('./routes/customer');
const apiRoutes = require('./routes/api');
const webhookRoutes = require('./routes/webhooks');

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
  resave: false,
  saveUninitialized: true,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Static files
app.use('/public', express.static(path.join(__dirname, 'public')));

// Shop context middleware
app.use((req, res, next) => {
  req.shopDomain = req.query.shop || (req.session ? req.session.shop : null);
  req.accessToken = req.session ? req.session.accessToken : null;
  next();
});

// Routes
app.use('/auth', authRoutes);
app.use('/admin', adminRoutes);
app.use('/customer', customerRoutes);
app.use('/api', apiRoutes);
app.use('/webhooks', webhookRoutes);

// Home route
app.get('/', (req, res) => {
  if (req.session && req.session.shop) {
    return res.redirect('/admin/dashboard');
  }
  res.render('index', { 
    title: 'Loyalty App - Install',
    shop: req.query.shop 
  });
});

// Install route
app.get('/install', (req, res) => {
  const shop = req.query.shop;
  if (!shop) {
    return res.render('install', { title: 'Install App' });
  }
  
  // Redirect to Shopify OAuth
  const redirectUrl = `/auth/authorize?shop=${shop}`;
  res.redirect(redirectUrl);
});

// Customer portal
app.get('/portal', (req, res) => {
  res.redirect('/customer/portal');
});

// Widget endpoint
app.get('/widget/:shopDomain', (req, res) => {
  const { shopDomain } = req.params;
  const WidgetService = require('./services/widgetService');
  const script = WidgetService.generateWidgetScript(shopDomain);
  
  if (script) {
    res.type('html').send(script);
  } else {
    res.status(404).send('Widget not configured for this shop');
  }
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).render('error', { 
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err : {}
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).render('error', { 
    message: 'Page not found',
    error: {}
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🎉 Loyalty App running on http://localhost:${PORT}`);
  console.log(`📦 Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app;
