const express = require('express');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize database
require('./database/init');

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Routes
const searchRoutes = require('./routes/search');
const influencerRoutes = require('./routes/influencers');
const outreachRoutes = require('./routes/outreach');
const dashboardRoutes = require('./routes/dashboard');

app.use('/', dashboardRoutes);
app.use('/search', searchRoutes);
app.use('/influencers', influencerRoutes);
app.use('/outreach', outreachRoutes);

// Home page redirect
app.get('/home', (req, res) => {
  res.redirect('/');
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).render('error', {
    title: 'Error',
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err : {}
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).render('error', {
    title: 'Not Found',
    message: 'Page not found'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Influencer Discovery App running on http://localhost:${PORT}`);
  console.log('Press Ctrl+C to quit.');
});

module.exports = app;
