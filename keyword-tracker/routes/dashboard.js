const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Keyword = require('../models/Keyword');
const rankTracker = require('../services/rankTracker');
const RecommendationService = require('../services/recommendation');

router.get('/', auth, async (req, res) => {
  try {
    const keywords = Keyword.getWithRankings(req.session.userId);
    
    // Calculate average position
    const positions = keywords.filter(k => k.latest_position !== null).map(k => k.latest_position);
    const avgPosition = positions.length > 0 
      ? Math.round(positions.reduce((a, b) => a + b, 0) / positions.length)
      : null;

    res.render('dashboard', {
      keywords,
      avgPosition,
      success: req.session.success,
      error: req.session.error
    });
    
    req.session.success = null;
    req.session.error = null;
  } catch (error) {
    console.error('Dashboard error:', error);
    res.render('dashboard', {
      keywords: [],
      avgPosition: null,
      error: 'A apărut o eroare la încărcarea dashboard-ului'
    });
  }
});

router.post('/keywords/add', auth, async (req, res) => {
  try {
    const { keywords } = req.body;
    
    if (!keywords) {
      req.session.error = 'Introdu cel puțin un cuvânt cheie';
      return res.redirect('/dashboard');
    }

    // Parse keywords (can be comma-separated or newline-separated)
    const keywordList = keywords.split(/[,\n]+/)
      .map(k => k.trim())
      .filter(k => k.length > 0);

    // Limit to 10 keywords
    const limitedKeywords = keywordList.slice(0, 10);

    // Check current count
    const currentCount = Keyword.countByUser(req.session.userId);
    if (currentCount + limitedKeywords.length > 10) {
      req.session.error = 'Poți adăuga maximum 10 cuvinte cheie';
      return res.redirect('/dashboard');
    }

    // Add keywords
    for (const keyword of limitedKeywords) {
      Keyword.create(req.session.userId, keyword);
    }

    req.session.success = `Am adăugat ${limitedKeywords.length} cuvinte cheie`;
    res.redirect('/dashboard');
  } catch (error) {
    console.error('Add keyword error:', error);
    req.session.error = 'A apărut o eroare la adăugarea cuvintelor cheie';
    res.redirect('/dashboard');
  }
});

router.post('/keywords/:id/delete', auth, async (req, res) => {
  try {
    const { id } = req.params;
    Keyword.delete(id, req.session.userId);
    req.session.success = 'Cuvântul cheie a fost șters';
    res.redirect('/dashboard');
  } catch (error) {
    console.error('Delete keyword error:', error);
    req.session.error = 'A apărut o eroare la ștergerea cuvântului cheie';
    res.redirect('/dashboard');
  }
});

router.post('/keywords/check-all', auth, async (req, res) => {
  try {
    await rankTracker.checkAllUserKeywords(req.session.userId);
    req.session.success = 'Am actualizat pozițiile pentru toate cuvintele cheie';
    res.redirect('/dashboard');
  } catch (error) {
    console.error('Check all error:', error);
    req.session.error = 'A apărut o eroare la verificarea pozițiilor';
    res.redirect('/dashboard');
  }
});

router.get('/keywords/:id/history', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const keyword = Keyword.findById(id);
    
    if (!keyword || keyword.user_id !== req.session.userId) {
      req.session.error = 'Cuvântul cheie nu a fost găsit';
      return res.redirect('/dashboard');
    }

    const history = await rankTracker.getRankingHistory(id, 30);
    const recommendations = RecommendationService.getByKeyword(id);

    res.render('keyword-detail', {
      keyword,
      history,
      recommendations
    });
  } catch (error) {
    console.error('Keyword detail error:', error);
    res.render('keyword-detail', {
      keyword: null,
      history: [],
      recommendations: [],
      error: 'A apărut o eroare la încărcarea detaliilor'
    });
  }
});

module.exports = router;
