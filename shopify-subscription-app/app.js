const express = require('express');
const session = require('express-session');
const path = require('path');
const cron = require('node-cron');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Database initialization
require('./config/database');

// Shopify configuration
const shopify = require('./config/shopify');

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'your-secret-key-change-in-production',
  resave: false,
  saveUninitialized: true,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Body parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files
app.use(express.static(path.join(__dirname, 'public')));

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Routes
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const portalRoutes = require('./routes/portal');
const widgetRoutes = require('./routes/widget');

app.use('/auth', authRoutes);
app.use('/admin', adminRoutes);
app.use('/portal', portalRoutes);
app.use('/widget', widgetRoutes);

// Home route
app.get('/', (req, res) => {
  if (req.session && req.session.shopify) {
    return res.redirect('/admin/dashboard');
  }
  res.redirect('/auth/login');
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Scheduled job - Process due subscriptions daily
cron.schedule('0 0 * * *', async () => {
  console.log('Running scheduled subscription processing...');
  try {
    const SubscriptionService = require('./services/SubscriptionService');
    const processed = await SubscriptionService.processDueSubscriptions();
    console.log(`Processed ${processed} subscriptions`);
  } catch (error) {
    console.error('Error processing subscriptions:', error);
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).send('Something went wrong!');
});

// 404 handler
app.use((req, res) => {
  res.status(404).send('Page not found');
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Subscription App running on port ${PORT}`);
  console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔗 Local: http://localhost:${PORT}`);
});

module.exports = app;
