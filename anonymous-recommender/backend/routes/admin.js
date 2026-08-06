const express = require('express');
const router = express.Router();
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

module.exports = (db) => {
  // Dashboard stats
  router.get('/stats', authMiddleware, adminMiddleware, (req, res) => {
    try {
      const stats = db.getDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error('Get dashboard stats error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  });

  // Get analytics
  router.get('/analytics', authMiddleware, adminMiddleware, (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      
      if (!startDate || !endDate) {
        return res.status(400).json({ error: 'Start date and end date required' });
      }
      
      const analytics = db.getAnalytics(startDate, endDate);
      res.json(analytics);
    } catch (error) {
      console.error('Get analytics error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  });

  // Get all recommendations (admin view)
  router.get('/recommendations', authMiddleware, adminMiddleware, (req, res) => {
    try {
      const page = parseInt(req.query.page) || 1;
      const perPage = parseInt(req.query.perPage) || 20;
      const recommendations = db.getAllRecommendations(page, perPage);
      const total = db.getTotalRecommendationsCount();
      
      res.json({
        recommendations,
        pagination: {
          page,
          perPage,
          total,
          totalPages: Math.ceil(total / perPage)
        }
      });
    } catch (error) {
      console.error('Get admin recommendations error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  });

  // Deactivate recommendation
  router.delete('/recommendations/:id', authMiddleware, adminMiddleware, (req, res) => {
    try {
      const result = db.deactivateRecommendation(parseInt(req.params.id));
      
      if (result.changes === 0) {
        return res.status(404).json({ error: 'Recommendation not found' });
      }
      
      db.logEvent('deactivate_recommendation', parseInt(req.params.id));
      
      res.json({ message: 'Recommendation deactivated successfully' });
    } catch (error) {
      console.error('Deactivate recommendation error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  });

  return router;
};
