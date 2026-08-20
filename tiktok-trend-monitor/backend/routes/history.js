const express = require('express');
const router = express.Router();
const trendService = require('../services/trend-service');

// Pagina de istoric
router.get('/history', async (req, res) => {
  try {
    const { trend_id, days = 30 } = req.query;
    
    let trend = null;
    let history = [];

    if (trend_id) {
      trend = await trendService.getTrendById(trend_id);
      if (trend) {
        history = await trendService.getTrendHistory(trend_id, parseInt(days));
      }
    }

    // Obține lista tuturor trend-urilor pentru dropdown
    const allTrends = await trendService.getTrends({ limit: 100 });

    res.render('history', {
      title: 'Istoric Trend-uri - TikTok Trend Monitor',
      trend,
      history,
      allTrends,
      selectedTrendId: trend_id || '',
      days: parseInt(days)
    });
  } catch (error) {
    console.error('Eroare la încărcarea istoricului:', error);
    res.render('error', { 
      message: 'Eroare la încărcarea istoricului', 
      error: error.message 
    });
  }
});

// API - Istoric complet
router.get('/api/history', async (req, res) => {
  try {
    const { trend_id, days = 30 } = req.query;
    
    if (!trend_id) {
      return res.status(400).json({ success: false, error: 'trend_id este obligatoriu' });
    }

    const history = await trendService.getTrendHistory(trend_id, parseInt(days));
    res.json({ success: true, data: history });
  } catch (error) {
    console.error('Eroare la obținerea istoricului:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
