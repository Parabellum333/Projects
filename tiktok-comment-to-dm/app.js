const express = require('express');
const path = require('path');
const helmet = require('helmet');
const cors = require('cors');
const config = require('./config');
const botService = require('./services/bot');

// Import routes
const viewsRouter = require('./routes/views');
const apiRouter = require('./routes/api');
const botRouter = require('./routes/bot');

const app = express();

// Security middleware
app.use(helmet({
  contentSecurityPolicy: false, // Disable for development
}));

// CORS
app.use(cors());

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files
app.use(express.static(path.join(__dirname, 'public')));

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Routes
app.use('/', viewsRouter);
app.use('/api', apiRouter);
app.use('/api/bot', botRouter);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).render('error', {
    title: '404 - Page Not Found',
    message: 'The page you are looking for does not exist.',
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    success: false,
    error: config.server.nodeEnv === 'development' ? err.message : 'Internal server error',
  });
});

// Start server
const PORT = config.server.port;
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════════╗
║   TikTok Comment to DM Bot                             ║
║   Server running on http://localhost:${PORT}            ║
║   Dashboard: http://localhost:${PORT}/                  ║
╚════════════════════════════════════════════════════════╝
  `);
  
  // Auto-start bot if configured
  if (config.bot.videoId) {
    console.log('Starting bot automatically...');
    botService.start(60000); // Check every minute
  } else {
    console.log('⚠️  No VIDEO_ID configured. Bot will not start automatically.');
    console.log('   Set VIDEO_ID in .env file or start manually via API.');
  }
});

module.exports = app;
