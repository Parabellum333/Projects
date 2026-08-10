const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const session = require('express-session');
require('dotenv').config();

const indexRoutes = require('./routes/index');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'budget-allocator-secret-key',
  resave: false,
  saveUninitialized: true,
  cookie: { secure: false } // Set to true in production with HTTPS
}));

// Routes
app.use('/', indexRoutes);

// Additional route mappings for better UX
app.get('/import', (req, res) => {
  res.render('import', { title: 'Import Data' });
});

app.get('/predict', (req, res) => {
  res.render('predict', { title: 'Budget Predictions' });
});

app.get('/export', async (req, res) => {
  try {
    const exportService = require('./services/exportService');
    const campaigns = exportService.getCsvData();
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=campaign_data.csv');

    if (!campaigns || campaigns.length === 0) {
      return res.send('CHANNEL,CAMPAIGN_NAME,DATE,SPEND,IMPRESSIONS,CLICKS,CONVERSIONS,REVENUE\n');
    }

    const csvHeader = 'CHANNEL,CAMPAIGN_NAME,DATE,SPEND,IMPRESSIONS,CLICKS,CONVERSIONS,REVENUE\n';
    const csvRows = campaigns.map(c => 
      `${c.channel},"${c.campaign_name}",${c.date},${c.spend},${c.impressions},${c.clicks},${c.conversions},${c.revenue}`
    ).join('\n');

    res.send(csvHeader + csvRows);
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).send('Error exporting data');
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).render('index', {
    aggregatedData: [],
    dailyStats: [],
    latestPrediction: null,
    modelStatus: { isTrained: false, channelStats: {} },
    error: 'Something went wrong! Please try again.'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).render('index', {
    aggregatedData: [],
    dailyStats: [],
    latestPrediction: null,
    modelStatus: { isTrained: false, channelStats: {} },
    error: 'Page not found'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   📊 Budget Allocator - Predictive Budget Management     ║
║                                                           ║
║   Server running on: http://localhost:${PORT}              ║
║                                                           ║
║   Features:                                               ║
║   • Import data from Google Ads, Meta, TikTok            ║
║   • ML-powered budget allocation predictions             ║
║   • Interactive dashboard with Chart.js                  ║
║   • CSV export functionality                             ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
  `);
});

module.exports = app;
