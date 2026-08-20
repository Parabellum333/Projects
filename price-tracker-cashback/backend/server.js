require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cron = require('node-cron');
const db = require('./config/database');
const apiRoutes = require('./routes/api');
const cashbackService = require('./services/cashbackService');
const productService = require('./services/productService');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Initialize default cashback offers
cashbackService.initializeDefaultOffers();

// API Routes
app.use('/api', apiRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Scheduled tasks
// Check price drops every hour
cron.schedule('0 * * * *', () => {
  console.log('Running scheduled price check...');
  try {
    const result = productService.checkPriceDrops();
    if (result.alerts && result.alerts.length > 0) {
      console.log(`Found ${result.alerts.length} price drop alerts`);
      // In production, send notifications to users
    }
  } catch (error) {
    console.error('Error in scheduled price check:', error);
  }
});

// Update cashback offers every 6 hours
cron.schedule('0 */6 * * *', () => {
  console.log('Updating cashback offers...');
  try {
    cashbackService.updateCashbackOffers();
  } catch (error) {
    console.error('Error updating cashback offers:', error);
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint not found'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Price Tracker Backend running on port ${PORT}`);
  console.log(`📊 API available at http://localhost:${PORT}/api`);
  console.log(`💚 Health check at http://localhost:${PORT}/health`);
});

module.exports = app;
