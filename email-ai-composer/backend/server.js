require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const config = require('./config');

// Import routes
const indexRoutes = require('./routes/index');
const emailRoutes = require('./routes/email');

const app = express();
const PORT = config.server.port;
const HOST = config.server.host;

// Middleware
app.use(cors({
  origin: ['chrome-extension://*'],
  methods: ['GET', 'POST', 'DELETE'],
  allowedHeaders: ['Content-Type']
}));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Routes
app.use('/api', indexRoutes);
app.use('/api', emailRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint not found'
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    message: 'Internal server error'
  });
});

// Start server
app.listen(PORT, HOST, () => {
  console.log('===========================================');
  console.log(`🚀 Email AI Composer Backend`);
  console.log(`📍 Server running on http://${HOST}:${PORT}`);
  console.log(`🔌 API available at http://${HOST}:${PORT}/api`);
  console.log('===========================================');
  console.log('');
  console.log('⚠️  Make sure to set your OPENAI_API_KEY in .env file');
  console.log('');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received. Shutting down gracefully...');
  process.exit(0);
});

module.exports = app;
