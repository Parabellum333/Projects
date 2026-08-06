require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const helmet = require('helmet');
const morgan = require('morgan');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet({ contentSecurityPolicy: false })); // Disable CSP for EJS
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files
app.use('/public', express.static(path.join(__dirname, '../frontend/public')));

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../frontend/views'));

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'default-secret-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: { 
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Auth middleware
const requireAuth = (req, res, next) => {
  if (req.session && req.session.userId) {
    next();
  } else {
    res.redirect('/login');
  }
};

// Routes
const authRoutes = require('./routes/auth-routes');
const dashboardRoutes = require('./routes/dashboard-routes');
const brandRoutes = require('./routes/brand-routes');
const campaignRoutes = require('./routes/campaign-routes');
const adCopyRoutes = require('./routes/ad-copy-routes');
const influencerRoutes = require('./routes/influencer-routes');
const budgetRoutes = require('./routes/budget-routes');
const contentRoutes = require('./routes/content-routes');
const auditRoutes = require('./routes/audit-routes');
const agentRoutes = require('./routes/agent-routes');
const trafficRoutes = require('./routes/traffic-routes');

// Use routes
app.use('/', authRoutes);
app.use('/dashboard', requireAuth, dashboardRoutes);
app.use('/api/brands', requireAuth, brandRoutes);
app.use('/api/campaigns', requireAuth, campaignRoutes);
app.use('/api/ad-copy', requireAuth, adCopyRoutes);
app.use('/api/influencers', requireAuth, influencerRoutes);
app.use('/api/budget', requireAuth, budgetRoutes);
app.use('/api/content', requireAuth, contentRoutes);
app.use('/api/audit', requireAuth, auditRoutes);
app.use('/api/agent', requireAuth, agentRoutes);
app.use('/api/traffic', requireAuth, trafficRoutes);

// Home page
app.get('/', (req, res) => {
  if (req.session.userId) {
    res.redirect('/dashboard');
  } else {
    res.render('home', { title: 'Marketing & Ads Platform' });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    success: false, 
    error: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong!' 
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).render('error', { 
    title: 'Page Not Found',
    message: 'The page you are looking for does not exist.'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   🚀 Marketing & Ads Platform                             ║
║   Running on http://localhost:${PORT}                      ║
║                                                           ║
║   Features:                                               ║
║   ✓ Campaign Performance Auditor                          ║
║   ✓ Omnichannel AI Agent                                  ║
║   ✓ Brand Voice Guardian                                  ║
║   ✓ AI-Slop Detector & Humanizer                          ║
║   ✓ Influencer Discovery & Outreach                       ║
║   ✓ Creative Assembly Line Builder                        ║
║   ✓ AI Ad Copy Generator                                  ║
║   ✓ Predictive Budget Allocator                           ║
║   ✓ Social Media Content Scheduler                        ║
║   ✓ Synthetic Signal Filter                               ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
  `);
});

module.exports = app;
