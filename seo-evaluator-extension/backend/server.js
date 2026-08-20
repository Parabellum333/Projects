require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

const analysisRoutes = require('./routes/analysis');
const evaluationsRoutes = require('./routes/evaluations');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS || '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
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
app.use('/api', analysisRoutes);
app.use('/api', evaluationsRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    aiEnabled: process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'your_openai_api_key_here'
  });
});

// API documentation endpoint
app.get('/api', (req, res) => {
  res.json({
    name: 'SEO Evaluator API',
    version: '1.0.0',
    endpoints: {
      health: 'GET /api/health',
      analyze: 'POST /api/analyze',
      improve: 'POST /api/improve',
      metaTags: 'POST /api/meta-tags',
      evaluations: {
        list: 'GET /api/evaluations',
        get: 'GET /api/evaluations/:id',
        create: 'POST /api/evaluations',
        update: 'PUT /api/evaluations/:id',
        delete: 'DELETE /api/evaluations/:id',
        byUrl: 'GET /api/evaluations/url/:url',
        stats: 'GET /api/evaluations/stats'
      }
    }
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not found',
    message: `Endpoint ${req.method} ${req.path} not found`
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════╗
║     SEO Evaluator Backend Server                  ║
╠═══════════════════════════════════════════════════╣
║  Server running on: http://localhost:${PORT}       ║
║  API Base URL: http://localhost:${PORT}/api        ║
║  Environment: ${process.env.NODE_ENV || 'development'}                          ║
║  AI Enabled: ${process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'your_openai_api_key_here' ? 'Yes' : 'No (local mode)'}                                     ║
╚═══════════════════════════════════════════════════╝
  `);
});

module.exports = app;
