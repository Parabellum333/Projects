require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const { shopifyAuth } = require('./middleware/auth');
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const ordersRoutes = require('./routes/orders');
const brandingRoutes = require('./routes/branding');
const { initializeDatabase } = require('./models/database');

const app = express();
const PORT = process.env.PORT || 3000;

// Inițializare baza de date
initializeDatabase();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '../public')));

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'default-secret-change-in-production',
  resave: false,
  saveUninitialized: true,
  cookie: { 
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Shopify OAuth middleware
app.use(shopifyAuth);

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Routes
app.get('/', (req, res) => {
  if (req.session.shopifyAccessToken) {
    res.redirect('/admin/dashboard');
  } else {
    res.render('pages/home', { 
      title: 'Shopify Branding App',
      shopUrl: process.env.SHOP_URL || ''
    });
  }
});

app.use('/auth', authRoutes);
app.use('/admin', adminRoutes);
app.use('/admin/orders', ordersRoutes);
app.use('/admin/branding', brandingRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).render('pages/error', { 
    title: 'Error',
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err : {}
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log('Shopify Branding App started successfully!');
});

module.exports = app;
