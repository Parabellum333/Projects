const express = require('express');
const path = require('path');
require('dotenv').config();

// Initialize database
require('./models/database');

const app = express();
const PORT = process.env.PORT || 3000;

// Import routes
const authRoutes = require('./routes/auth');
const meetingRoutes = require('./routes/meetings');
const subscriptionRoutes = require('./routes/subscription');

// Session middleware
const session = require('express-session');
app.use(session({
  secret: process.env.SESSION_SECRET || 'your-secret-key-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Make user available in all views
app.use((req, res, next) => {
  res.locals.user = req.session?.user || null;
  next();
});

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Static files
app.use(express.static(path.join(__dirname, 'public')));

// Body parser middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/', authRoutes);
app.use('/auth', authRoutes);
app.use('/dashboard', meetingRoutes);
app.use('/subscription', subscriptionRoutes);

// Home page
app.get('/', (req, res) => {
  res.render('index', {
    user: req.session?.user || null
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).render('error', {
    message: 'Pagina nu a fost găsită',
    user: req.session?.user || null
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).render('error', {
    message: 'A apărut o eroare neașteptată',
    error: process.env.NODE_ENV === 'development' ? err : {},
    user: req.session?.user || null
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Serverul rulează pe http://localhost:${PORT}`);
  console.log(`📊 Mediu: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app;
