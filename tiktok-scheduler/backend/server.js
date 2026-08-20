require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const passport = require('./middleware/passport');
const db = require('./models/database');

// Import routes
const indexRoutes = require('./routes/index');
const dashboardRoutes = require('./routes/dashboard');
const postsRoutes = require('./routes/posts');
const reportsRoutes = require('./routes/reports');
const exportRoutes = require('./routes/export');

// Initialize scheduler
require('./services/scheduler');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../views'));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files
app.use('/public', express.static(path.join(__dirname, '../public')));
app.use('/uploads', express.static(path.join(__dirname, '../data/uploads')));

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'your-secret-key-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Passport middleware
app.use(passport.initialize());
app.use(passport.session());

// Make user available in all views
app.use((req, res, next) => {
  res.locals.user = req.user || null;
  res.locals.isAuthenticated = req.isAuthenticated();
  next();
});

// Routes
app.use('/', indexRoutes);
app.use('/dashboard', dashboardRoutes);
app.use('/posts', postsRoutes);
app.use('/reports', reportsRoutes);
app.use('/export', exportRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).render('pages/error', { 
    title: 'Eroare',
    error: process.env.NODE_ENV === 'development' ? err : { message: 'A apărut o eroare' }
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).render('pages/error', {
    title: 'Pagina nu a fost găsită',
    error: { message: 'Pagina pe care o cauți nu există' }
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log('Environment:', process.env.NODE_ENV || 'development');
});

module.exports = app;
