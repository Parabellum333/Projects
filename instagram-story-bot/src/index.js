require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');

// Import services
const DatabaseService = require('./services/database');
const InstagramService = require('./services/instagram');
const BotService = require('./services/bot');

// Import routes
const webhookRoutes = require('./routes/webhook');
const apiRoutes = require('./routes/api');
const dashboardRoutes = require('./routes/dashboard');

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '../public')));

// Set EJS as view engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../views'));

// Initialize database
const dbPath = process.env.DATABASE_PATH || './database/instagram_bot.db';
const databaseService = new DatabaseService(dbPath);

// Initialize Instagram service
const instagramService = new InstagramService(
  process.env.INSTAGRAM_ACCESS_TOKEN,
  process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID
);

// Initialize bot service
const botService = new BotService(instagramService, databaseService);

// Make services available to routes
app.set('databaseService', databaseService);
app.set('instagramService', instagramService);
app.set('botService', botService);

// Routes
app.use('/webhook', webhookRoutes);
app.use('/api', apiRoutes);
app.use('/', dashboardRoutes);

// API documentation route
app.get('/api-docs', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/api-docs.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Instagram Story Bot server running on port ${PORT}`);
  console.log(`Dashboard available at http://localhost:${PORT}`);
  console.log(`Webhook endpoint at http://localhost:${PORT}/webhook`);
  console.log(`API endpoints at http://localhost:${PORT}/api`);
  
  // Optionally start the bot polling
  if (process.env.AUTO_POLLING === 'true') {
    const pollingInterval = parseInt(process.env.POLLING_INTERVAL) || 60000;
    botService.startPolling(pollingInterval);
  }
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  botService.stopPolling();
  databaseService.close();
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received. Shutting down gracefully...');
  botService.stopPolling();
  databaseService.close();
  process.exit(0);
});

module.exports = app;
