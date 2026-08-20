require('dotenv').config();
const express = require('express');
const cookieParser = require('cookie-parser');
const path = require('path');
const db = require('./database/init');

const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const apiRoutes = require('./routes/api');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Simple session middleware (in production, use express-session with Redis)
app.use((req, res, next) => {
  if (!req.session) {
    req.session = {};
  }
  
  // Get shop from query param for initial auth
  if (req.query.shop) {
    req.session.shop = req.query.shop;
  }
  
  next();
});

// Static files
app.use('/css', express.static(path.join(__dirname, 'public/css')));

// Views
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Routes
app.use('/auth', authRoutes);
app.use('/', adminRoutes);
app.use('/api', apiRoutes);

// Home route
app.get('/', (req, res) => {
  const shop = req.session.shop || req.query.shop;
  
  if (shop) {
    return res.redirect('/dashboard?shop=' + shop);
  }
  
  res.render('home', { 
    title: 'Supplier Performance Monitor',
    shop: null
  });
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).send('Something broke!');
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Database initialized at ${process.env.DATABASE_PATH || './database/suppliers.db'}`);
});

module.exports = app;
