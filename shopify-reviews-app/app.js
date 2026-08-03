const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
require('dotenv').config();

const app = express();

// Import routes
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const widgetRoutes = require('./routes/widget');
const apiRoutes = require('./routes/api');
const webhookRoutes = require('./routes/webhooks');

// Initialize database
require('./models/database');

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// Request logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Routes
app.use('/auth', authRoutes);
app.use('/admin', adminRoutes);
app.use('/widget', widgetRoutes);
app.use('/api', apiRoutes);
app.use('/webhooks', webhookRoutes);

// Home route
app.get('/', (req, res) => {
  res.redirect('/auth');
});

// Review page (for email links)
app.get('/review', async (req, res) => {
  const { shop, product, order, email } = req.query;
  
  if (!shop || !product || !email) {
    return res.status(400).send('Missing required parameters');
  }
  
  // Render a pre-filled review form
  res.render('review-form', {
    shop,
    product_id: product,
    order_id: order,
    customer_email: email,
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).render('error', {
    message: err.message || 'Internal Server Error',
    error: process.env.NODE_ENV === 'development' ? err : {},
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).render('error', {
    message: 'Page not found',
  });
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`App URL: ${process.env.APP_URL || `http://localhost:${PORT}`}`);
});

module.exports = app;
