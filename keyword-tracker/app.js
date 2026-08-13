require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const cron = require('node-cron');

const db = require('./models/database');
const authMiddleware = require('./middleware/auth');
const rankTracker = require('./services/rankTracker');

// Import routes
const indexRoutes = require('./routes/index');
const authRoutes = require('./routes/auth');
const loginRoutes = require('./routes/login');
const dashboardRoutes = require('./routes/dashboard');
const pricingRoutes = require('./routes/pricing');

const app = express();
const PORT = process.env.PORT || 3000;

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'your-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Make user available in all views
app.use((req, res, next) => {
  res.locals.user = req.session.userId ? require('./models/User').findById(req.session.userId) : null;
  next();
});

// Routes
app.use('/', indexRoutes);
app.use('/', authRoutes);
app.use('/login', loginRoutes);
app.use('/logout', loginRoutes);
app.use('/dashboard', dashboardRoutes);
app.use('/pricing', pricingRoutes);

// Daily cron job to check all keywords
cron.schedule('0 9 * * *', async () => {
  console.log('Running daily keyword ranking check...');
  
  try {
    const keywords = db.prepare('SELECT * FROM keywords').all();
    
    for (const keyword of keywords) {
      try {
        await rankTracker.checkKeywordRanking(keyword.id);
        await new Promise(resolve => setTimeout(resolve, 1000)); // Rate limiting
      } catch (error) {
        console.error(`Error checking keyword ${keyword.keyword}:`, error.message);
      }
    }
    
    console.log('Daily keyword check completed.');
  } catch (error) {
    console.error('Cron job error:', error.message);
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).render('index', {
    error: 'A apărut o eroare neașteptată'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).render('index', {
    error: 'Pagina nu a fost găsită'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log('Environment:', process.env.NODE_ENV || 'development');
});

module.exports = app;
