const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const session = require('express-session');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Database initialization
const db = require('./database/db');

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'default-secret-key',
  resave: false,
  saveUninitialized: true,
  cookie: { secure: false } // Set to true in production with HTTPS
}));

// Routes
const dashboardRoutes = require('./routes/dashboard');
const leadsRoutes = require('./routes/leads');
const scannersRoutes = require('./routes/scanners');
const websiteRoutes = require('./routes/website');

app.use('/', dashboardRoutes);
app.use('/leads', leadsRoutes);
app.use('/scanners', scannersRoutes);
app.use('/scanners', websiteRoutes);

// Home redirect
app.get('/home', (req, res) => {
  res.redirect('/');
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).render('error', {
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err : {},
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).render('error', {
    message: 'Page not found',
    error: {},
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Lead Generator application running on http://localhost:${PORT}`);
  console.log('Press Ctrl+C to stop the server');
});

module.exports = app;
