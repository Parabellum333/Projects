require('dotenv').config();
const express = require('express');
const cors = require('cors');
const Database = require('./database');
const AIService = require('./services/aiService');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize database
const db = new Database();
db.initialize();

// Initialize AI service
const aiService = new AIService();

// Store for tab activity (for AI learning)
const tabActivityStore = {};

/**
 * POST /api/recommend
 * Check with AI if a tab should be kept active based on user behavior
 */
app.post('/api/recommend', async (req, res) => {
  try {
    const { url, title, timestamp } = req.body;
    
    if (!url) {
      return res.status(400).json({ error: 'URL is required' });
    }
    
    // Record tab activity
    recordTabActivity(url, title);
    
    // Get domain from URL
    const domain = new URL(url).hostname.replace('www.', '');
    
    // Check if we have enough data for AI recommendation
    const activityData = getTabActivity(domain);
    
    // If we don't have enough data, use default behavior
    if (activityData.visitCount < 5) {
      return res.json({ 
        keepActive: false, 
        reason: 'Insufficient data for AI recommendation',
        visitCount: activityData.visitCount
      });
    }
    
    // Get AI recommendation
    const recommendation = await aiService.getRecommendation({
      url,
      title,
      domain,
      activityData
    });
    
    // Log the suspend event
    db.logSuspendEvent({
      url,
      title,
      domain,
      timestamp
    });
    
    res.json({
      keepActive: recommendation.keepActive,
      confidence: recommendation.confidence,
      reason: recommendation.reason,
      visitCount: activityData.visitCount
    });
    
  } catch (error) {
    console.error('Error in /api/recommend:', error);
    res.status(500).json({ 
      error: 'AI recommendation failed',
      keepActive: false 
    });
  }
});

/**
 * POST /api/suspend
 * Log a tab suspension event
 */
app.post('/api/suspend', async (req, res) => {
  try {
    const { id, url, title, favicon, suspendedAt } = req.body;
    
    const domain = url ? new URL(url).hostname.replace('www.', '') : 'unknown';
    
    db.logSuspendEvent({
      url,
      title,
      domain,
      timestamp: suspendedAt || Date.now()
    });
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error in /api/suspend:', error);
    res.status(500).json({ error: 'Failed to log suspend event' });
  }
});

/**
 * GET /api/stats
 * Get statistics about suspended tabs
 */
app.get('/api/stats', async (req, res) => {
  try {
    const stats = db.getStats();
    res.json(stats);
  } catch (error) {
    console.error('Error in /api/stats:', error);
    res.status(500).json({ error: 'Failed to get stats' });
  }
});

/**
 * GET /api/activity/:domain
 * Get activity data for a specific domain
 */
app.get('/api/activity/:domain', async (req, res) => {
  try {
    const { domain } = req.params;
    const activityData = getTabActivity(domain);
    res.json(activityData);
  } catch (error) {
    console.error('Error in /api/activity:', error);
    res.status(500).json({ error: 'Failed to get activity data' });
  }
});

/**
 * GET /api/health
 * Health check endpoint
 */
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'healthy',
    timestamp: Date.now(),
    openaiConfigured: !!process.env.OPENAI_API_KEY
  });
});

// Helper function to record tab activity
function recordTabActivity(url, title) {
  try {
    const domain = new URL(url).hostname.replace('www.', '');
    
    if (!tabActivityStore[domain]) {
      tabActivityStore[domain] = {
        domain,
        visitCount: 0,
        titles: [],
        lastVisited: 0,
        avgSessionDuration: 0,
        visitHistory: []
      };
    }
    
    const data = tabActivityStore[domain];
    data.visitCount++;
    data.lastVisited = Date.now();
    
    if (title && !data.titles.includes(title)) {
      data.titles.push(title);
      if (data.titles.length > 10) {
        data.titles.shift();
      }
    }
    
    data.visitHistory.push(Date.now());
    if (data.visitHistory.length > 100) {
      data.visitHistory.shift();
    }
    
  } catch (error) {
    console.error('Error recording tab activity:', error);
  }
}

// Helper function to get tab activity
function getTabActivity(domain) {
  return tabActivityStore[domain] || {
    domain,
    visitCount: 0,
    titles: [],
    lastVisited: 0,
    avgSessionDuration: 0,
    visitHistory: []
  };
}

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Smart Tab Manager Backend running on http://localhost:${PORT}`);
  console.log(`📊 Database: ${process.env.DATABASE_PATH || './data/tabs.db'}`);
  console.log(`🤖 OpenAI API: ${process.env.OPENAI_API_KEY ? 'Configured' : 'Not configured'}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down gracefully...');
  db.close();
  process.exit(0);
});
