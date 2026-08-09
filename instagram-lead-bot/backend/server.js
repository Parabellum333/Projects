require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');

// Import routes
const leadsRoutes = require('./routes/leads');
const botRoutes = require('./routes/bot');
const keywordsRoutes = require('./routes/keywords');
const templatesRoutes = require('./routes/templates');

// Import services
const botService = require('./services/botService');

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet());
app.use(cors());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use('/api/', limiter);

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files for dashboard
app.use(express.static(path.join(__dirname, '../public')));

// API Routes
app.use('/api/leads', leadsRoutes);
app.use('/api/bot', botRoutes);
app.use('/api/keywords', keywordsRoutes);
app.use('/api/templates', templatesRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    success: true, 
    message: 'Instagram Lead Bot API is running',
    timestamp: new Date().toISOString()
  });
});

// Dashboard route
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Start the server
app.listen(PORT, () => {
  console.log(`🚀 Instagram Lead Bot server running on port ${PORT}`);
  console.log(`📊 Dashboard available at http://localhost:${PORT}`);
  console.log(`🔌 API endpoints available at http://localhost:${PORT}/api`);

  // Auto-start bot if POST_ID is configured
  const postId = process.env.INSTAGRAM_POST_ID;
  if (postId) {
    console.log(`🤖 Auto-starting bot for post: ${postId}`);
    botService.start(postId, 5);
  }
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  botService.stop();
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully...');
  botService.stop();
  process.exit(0);
});

module.exports = app;
