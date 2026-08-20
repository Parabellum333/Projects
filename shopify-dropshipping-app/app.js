const express = require('express');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const path = require('path');
require('dotenv').config();

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 3000;

// Import services and middleware
const DatabaseService = require('./models/DatabaseService');
const AuthMiddleware = require('./middleware/auth');
const SyncService = require('./services/SyncService');
const AutomationService = require('./services/AutomationService');

// Initialize database
const dbPath = process.env.DATABASE_PATH || path.join(__dirname, 'data', 'database.sqlite');
const db = new DatabaseService(dbPath);

// Initialize middleware
const authMiddleware = new AuthMiddleware(db);

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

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

// Apply session middleware to all routes
app.use(authMiddleware.ensureSession.bind(authMiddleware));

// Routes
const authRoutes = require('./routes/auth')(db, authMiddleware);
const dashboardRoutes = require('./routes/dashboard')(db, authMiddleware);
const settingsRoutes = require('./routes/settings')(db, authMiddleware);
const webhookRoutes = require('./routes/webhooks')(db, authMiddleware);
const ordersRoutes = require('./routes/orders')(db, authMiddleware);
const reportsRoutes = require('./routes/reports')(db, authMiddleware);

app.use('/auth', authRoutes);
app.use('/dashboard', dashboardRoutes);
app.use('/dashboard/orders', ordersRoutes);
app.use('/dashboard/reports', reportsRoutes);
app.use('/dashboard/settings', settingsRoutes);
app.use('/webhooks', webhookRoutes);

// Root route - redirect to auth or dashboard
app.get('/', (req, res) => {
  if (req.session && req.session.shop) {
    const shop = db.getShopByDomain(req.session.shop);
    if (shop && shop.access_token) {
      return res.redirect('/dashboard');
    }
  }
  res.redirect('/auth');
});

// Auth installation page
app.get('/auth', (req, res) => {
  res.render('auth/install', { 
    title: 'Install',
    error: null,
    shop: req.query.shop || null
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).send('Page not found');
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).send('Internal server error');
});

// Start sync service
const syncService = new SyncService(db);
syncService.startSyncJobs();

// Start automation service
const automationService = new AutomationService(db);
automationService.startAutomationJobs();

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Dropshipping App running on port ${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`💾 Database: ${dbPath}`);
  console.log(`⚙️  Automation jobs scheduled`);
});

module.exports = app;
