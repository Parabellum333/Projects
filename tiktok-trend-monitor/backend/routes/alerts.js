const express = require('express');
const router = express.Router();
const trendService = require('../services/trend-service');

// Pagina de alerte
router.get('/alerts', async (req, res) => {
  try {
    const email = req.query.email || '';
    const alerts = email ? await trendService.getUserAlerts(email) : [];
    
    res.render('alerts', {
      title: 'Alerte - TikTok Trend Monitor',
      alerts,
      email,
      categories: ['music', 'dance', 'comedy', 'food', 'beauty', 'fitness', 'lifestyle', 'general', 'editing', 'fun'],
      countries: [
        { code: '', name: 'Toate țările' },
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
    console.error('Eroare la încărcarea paginii de alerte:', error);
    res.render('error', { 
      message: 'Eroare la încărcarea paginii de alerte', 
      error: error.message 
    });
  }
});

// API - Adaugă alertă
router.post('/api/alerts', async (req, res) => {
  try {
    const { email, trend_type, category, country, view_threshold, like_threshold } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, error: 'Email-ul este obligatoriu' });
    }

    const alertId = await trendService.addUserAlert({
      email,
      trend_type: trend_type || null,
      category: category || null,
      country: country || null,
      view_threshold: parseInt(view_threshold) || 100000,
      like_threshold: parseInt(like_threshold) || 10000
    });

    res.json({ 
      success: true, 
      message: 'Alerta a fost creată cu succes!',
      data: { id: alertId }
    });
  } catch (error) {
    console.error('Eroare la crearea alertei:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// API - Obține alertele unui utilizator
router.get('/api/alerts/:email', async (req, res) => {
  try {
    const alerts = await trendService.getUserAlerts(req.params.email);
    res.json({ success: true, data: alerts });
  } catch (error) {
    console.error('Eroare la obținerea alertelor:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// API - Șterge alertă
router.delete('/api/alerts/:id', async (req, res) => {
  try {
    await trendService.deleteAlert(req.params.id);
    res.json({ success: true, message: 'Alerta a fost ștersă cu succes!' });
  } catch (error) {
    console.error('Eroare la ștergerea alertei:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// API - Actualizează status alertă
router.put('/api/alerts/:id/toggle', async (req, res) => {
  try {
    const { is_active } = req.body;
    
    return new Promise((resolve, reject) => {
      const db = require('../config/database');
      db.run('UPDATE user_alerts SET is_active = ? WHERE id = ?', 
        [is_active ? 1 : 0, req.params.id], 
        (err) => {
          if (err) {
            res.status(500).json({ success: false, error: err.message });
          } else {
            res.json({ success: true, message: 'Status actualizat!' });
          }
        }
      );
    });
  } catch (error) {
    console.error('Eroare la actualizarea statusului:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
