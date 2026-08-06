const express = require('express');
const router = express.Router();
const trendService = require('../services/trend-service');

// Dashboard - Pagina principală
router.get('/', async (req, res) => {
  try {
    const { type, category, country } = req.query;
    
    const filters = {
      type: type || null,
      category: category || null,
      country: country || 'global',
      limit: 50
    };

    const trends = await trendService.getTrends(filters);
    const topTrends = await trendService.getTopTrends(10);
    const stats = await trendService.getStats();

    res.render('dashboard', {
      title: 'Dashboard - TikTok Trend Monitor',
      trends,
      topTrends,
      stats,
      filters,
      categories: ['music', 'dance', 'comedy', 'food', 'beauty', 'fitness', 'lifestyle', 'general', 'editing', 'fun'],
      countries: [
        { code: 'global', name: 'Global' },
        { code: 'US', name: 'Statele Unite' },
        { code: 'GB', name: 'Regatul Unit' },
        { code: 'RO', name: 'România' },
        { code: 'DE', name: 'Germania' },
        { code: 'FR', name: 'Franța' },
        { code: 'IT', name: 'Italia' },
        { code: 'ES', name: 'Spania' },
        { code: 'BR', name: 'Brazilia' },
        { code: 'JP', name: 'Japonia' },
        { code: 'KR', name: 'Coreea de Sud' }
      ]
    });
  } catch (error) {
    console.error('Eroare la încărcarea dashboard-ului:', error);
    res.render('error', { 
      message: 'Eroare la încărcarea dashboard-ului', 
      error: error.message 
    });
  }
});

// API - Obține trend-uri
router.get('/api/trends', async (req, res) => {
  try {
    const { type, category, country, limit, offset } = req.query;
    
    const filters = {
      type: type || null,
      category: category || null,
      country: country || null,
      limit: parseInt(limit) || 50,
      offset: parseInt(offset) || 0
    };

    const trends = await trendService.getTrends(filters);
    res.json({ success: true, data: trends });
  } catch (error) {
    console.error('Eroare la obținerea trend-urilor:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// API - Obține un trend specific
router.get('/api/trends/:id', async (req, res) => {
  try {
    const trend = await trendService.getTrendById(req.params.id);
    
    if (!trend) {
      return res.status(404).json({ success: false, error: 'Trend-ul nu a fost găsit' });
    }

    const history = await trendService.getTrendHistory(req.params.id, 30);
    
    res.json({ 
      success: true, 
      data: { ...trend, history } 
    });
  } catch (error) {
    console.error('Eroare la obținerea trend-ului:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// API - Istoric trend
router.get('/api/trends/:id/history', async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const history = await trendService.getTrendHistory(req.params.id, parseInt(days));
    
    res.json({ success: true, data: history });
  } catch (error) {
    console.error('Eroare la obținerea istoricului:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// API - Top trend-uri
router.get('/api/top-trends', async (req, res) => {
  try {
    const { limit = 10, type } = req.query;
    const topTrends = await trendService.getTopTrends(parseInt(limit), type || null);
    
    res.json({ success: true, data: topTrends });
  } catch (error) {
    console.error('Eroare la obținerea top trend-urilor:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// API - Sincronizează trend-uri
router.post('/api/sync', async (req, res) => {
  try {
    const { country = 'US' } = req.body;
    const count = await trendService.syncTrends(country);
    
    res.json({ 
      success: true, 
      message: `Sincronizare completă. ${count} trend-uri actualizate.`,
      count 
    });
  } catch (error) {
    console.error('Eroare la sincronizare:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// API - Statistici
router.get('/api/stats', async (req, res) => {
  try {
    const stats = await trendService.getStats();
    res.json({ success: true, data: stats });
  } catch (error) {
    console.error('Eroare la obținerea statisticilor:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
