require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');
const recoveryScheduler = require('./services/recovery_scheduler');

// Import routes
const indexRoutes = require('./routes/index');
const webhookRoutes = require('./routes/webhooks');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize database
require('./models/database');

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Set EJS as template engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Routes
app.use('/', indexRoutes);
app.use('/webhooks', webhookRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).send('Page not found');
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).send('Internal server error');
});

// Start the recovery scheduler
recoveryScheduler.start();

// Start server
app.listen(PORT, () => {
  console.log(`🛒 Cart Recovery App running on port ${PORT}`);
  console.log(`📊 Dashboard: http://localhost:${PORT}/admin/dashboard`);
  console.log(`🔗 Webhooks endpoint: http://localhost:${PORT}/webhooks`);
  console.log(`💚 Health check: http://localhost:${PORT}/health`);
});

module.exports = app;
