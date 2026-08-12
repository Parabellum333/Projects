require('dotenv').config();

const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const Database = require('./models/database');
const summarizeRoutes = require('./routes/summarize');
const actionItemsRoutes = require('./routes/actionItems');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: ['chrome-extension://*', 'http://localhost:*'],
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));

// Logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// Routes
app.use('/api/summarize', summarizeRoutes);
app.use('/api/action-items', actionItemsRoutes);

// Get all summaries
app.get('/api/summaries', async (req, res) => {
  try {
    const db = Database.getInstance();
    const summaries = db.getAllSummaries();
    res.json({ success: true, summaries });
  } catch (error) {
    console.error('Error getting summaries:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get summary by ID
app.get('/api/summaries/:id', async (req, res) => {
  try {
    const db = Database.getInstance();
    const summary = db.getSummaryById(req.params.id);
    
    if (!summary) {
      return res.status(404).json({ success: false, error: 'Summary not found' });
    }
    
    res.json({ success: true, summary });
  } catch (error) {
    console.error('Error getting summary:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete summary
app.delete('/api/summaries/:id', async (req, res) => {
  try {
    const db = Database.getInstance();
    db.deleteSummary(req.params.id);
    res.json({ success: true, message: 'Summary deleted' });
  } catch (error) {
    console.error('Error deleting summary:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ 
    success: false, 
    error: 'Internal server error',
    details: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ 
    success: false, 
    error: 'Endpoint not found' 
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Meeting Summarizer Backend running on port ${PORT}`);
  console.log(`📝 API available at http://localhost:${PORT}/api`);
  console.log(`❤️  Health check at http://localhost:${PORT}/health`);
  
  // Initialize database
  try {
    const db = Database.getInstance();
    console.log('✅ Database initialized successfully');
  } catch (error) {
    console.error('❌ Database initialization failed:', error.message);
  }
});

module.exports = app;
