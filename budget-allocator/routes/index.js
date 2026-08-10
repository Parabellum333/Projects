const express = require('express');
const router = express.Router();
const Campaign = require('../models/Campaign');
const Prediction = require('../models/Prediction');
const mlModel = require('../services/mlModel');
const googleAdsService = require('../services/googleAdsService');
const metaAdsService = require('../services/metaAdsService');
const tiktokAdsService = require('../services/tiktokAdsService');
const exportService = require('../services/exportService');

// Dashboard
router.get('/', async (req, res) => {
  try {
    const aggregatedData = Campaign.getAggregatedByChannel();
    const dailyStats = Campaign.getDailyStats(30);
    const latestPrediction = Prediction.getLatest();
    const modelStatus = mlModel.getModelStatus();

    res.render('index', {
      aggregatedData,
      dailyStats,
      latestPrediction,
      modelStatus
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.render('index', {
      aggregatedData: [],
      dailyStats: [],
      latestPrediction: null,
      modelStatus: { isTrained: false, channelStats: {} },
      error: 'Error loading dashboard data'
    });
  }
});

// Import data from ad platforms
router.post('/import/:platform', async (req, res) => {
  try {
    const { platform } = req.params;
    let result;

    switch (platform) {
      case 'google':
        result = await googleAdsService.importData();
        break;
      case 'meta':
        result = await metaAdsService.importData();
        break;
      case 'tiktok':
        result = await tiktokAdsService.importData();
        break;
      case 'all':
        const [google, meta, tiktok] = await Promise.all([
          googleAdsService.importData(),
          metaAdsService.importData(),
          tiktokAdsService.importData()
        ]);
        result = {
          success: true,
          count: (google.count || 0) + (meta.count || 0) + (tiktok.count || 0),
          details: { google, meta, tiktok }
        };
        break;
      default:
        return res.status(400).json({ success: false, error: 'Invalid platform' });
    }

    res.json(result);
  } catch (error) {
    console.error('Import error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Train ML model
router.post('/train', async (req, res) => {
  try {
    const result = await mlModel.trainModel();
    res.json(result);
  } catch (error) {
    console.error('Training error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get model status
router.get('/model-status', (req, res) => {
  const status = mlModel.getModelStatus();
  res.json(status);
});

// Predict optimal allocation
router.post('/predict', async (req, res) => {
  try {
    const { budget } = req.body;

    if (!budget || budget <= 0) {
      return res.status(400).json({ success: false, error: 'Invalid budget amount' });
    }

    const allocation = mlModel.calculateOptimalAllocation(parseFloat(budget));
    
    // Save prediction
    Prediction.save({
      total_budget: parseFloat(budget),
      google_ads_allocation: allocation.google_ads,
      meta_allocation: allocation.meta,
      tiktok_allocation: allocation.tiktok,
      predicted_revenue: allocation.predicted_revenue
    });

    res.json({
      success: true,
      allocation: {
        google_ads: parseFloat(allocation.google_ads.toFixed(2)),
        meta: parseFloat(allocation.meta.toFixed(2)),
        tiktok: parseFloat(allocation.tiktok.toFixed(2)),
        predicted_revenue: parseFloat(allocation.predicted_revenue.toFixed(2)),
        total_budget: parseFloat(budget)
      },
      roasValues: allocation.roasValues || {}
    });
  } catch (error) {
    console.error('Prediction error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get historical predictions
router.get('/predictions', (req, res) => {
  const predictions = Prediction.getAll(50);
  res.json(predictions);
});

// Export to CSV
router.get('/export', async (req, res) => {
  try {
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
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get campaign data for charts
router.get('/api/campaigns', (req, res) => {
  const { channel, startDate, endDate } = req.query;
  const filters = {};
  
  if (channel) filters.channel = channel;
  if (startDate) filters.startDate = startDate;
  if (endDate) filters.endDate = endDate;

  const campaigns = Campaign.getAll(filters);
  res.json(campaigns);
});

// Get aggregated stats
router.get('/api/stats', (req, res) => {
  const aggregatedData = Campaign.getAggregatedByChannel();
  const dailyStats = Campaign.getDailyStats(30);
  
  res.json({
    aggregated: aggregatedData,
    daily: dailyStats
  });
});

// Clear all data
router.delete('/data/clear', (req, res) => {
  try {
    Campaign.deleteAll();
    res.json({ success: true, message: 'All campaign data cleared' });
  } catch (error) {
    console.error('Clear data error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
