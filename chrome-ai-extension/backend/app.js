const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const logger = require('./config/logger');
const db = require('./config/database');

// Import routes
const aiRoutes = require('./routes/ai-routes');
const meetingRoutes = require('./routes/meeting-routes');
const seoRoutes = require('./routes/seo-routes');
const priceTrackerRoutes = require('./routes/price-tracker-routes');
const tabManagerRoutes = require('./routes/tab-manager-routes');
const pdfRoutes = require('./routes/pdf-routes');
const userRoutes = require('./routes/user-routes');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'chrome-extension://*',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`);
  next();
});

// Initialize database
db.initialize();

// Routes
app.use('/api/ai', aiRoutes);
app.use('/api/meetings', meetingRoutes);
app.use('/api/seo', seoRoutes);
app.use('/api/prices', priceTrackerRoutes);
app.use('/api/tabs', tabManagerRoutes);
app.use('/api/pdf', pdfRoutes);
app.use('/api/users', userRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err, req, res, next) => {
  logger.error(err.stack);
  res.status(500).json({ 
    error: 'Something went wrong!',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Start server
app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
  logger.info(`Environment: ${process.env.NODE_ENV}`);
});

module.exports = app;
