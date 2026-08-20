const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const User = require('../models/User');
const Email = require('../models/Email');

// Statistics dashboard
router.get('/statistics', requireAuth, async (req, res) => {
  try {
    const user = User.findById(req.session.userId);
    
    // Get date range (last 30 days)
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 30);

    const stats = Email.getStatsByUser(user.id, startDate.toISOString(), endDate.toISOString());

    // Get emails by category for chart
    const allEmails = Email.findAllByUser(user.id);
    const categoryData = {
      urgent: allEmails.filter(e => e.category === 'urgent').length,
      social: allEmails.filter(e => e.category === 'social').length,
      promotions: allEmails.filter(e => e.category === 'promotions').length,
      spam: allEmails.filter(e => e.category === 'spam').length
    };

    // Get urgency distribution
    const urgencyData = {
      high: allEmails.filter(e => e.urgencyLevel === 'high').length,
      medium: allEmails.filter(e => e.urgencyLevel === 'medium').length,
      low: allEmails.filter(e => e.urgencyLevel === 'low').length
    };

    // Calculate daily stats for the last 7 days
    const dailyStats = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dayStart = new Date(date.setHours(0, 0, 0, 0));
      const dayEnd = new Date(date.setHours(23, 59, 59, 999));

      const dayStats = Email.getStatsByUser(user.id, dayStart.toISOString(), dayEnd.toISOString());
      dailyStats.push({
        date: date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
        total: dayStats.total_emails || 0,
        urgent: dayStats.urgent_count || 0
      });
    }

    res.render('pages/statistics', {
      user: req.session.user,
      stats,
      categoryData,
      urgencyData,
      dailyStats,
      title: 'Statistics'
    });
  } catch (error) {
    console.error('Error loading statistics:', error.message);
    res.render('pages/error', {
      message: 'Error loading statistics',
      error: error.message,
      title: 'Error'
    });
  }
});

// API endpoint for statistics
router.get('/api/stats', requireAuth, async (req, res) => {
  try {
    const user = User.findById(req.session.userId);
    const allEmails = Email.findAllByUser(user.id);

    const stats = {
      total: allEmails.length,
      byCategory: {
        urgent: allEmails.filter(e => e.category === 'urgent').length,
        social: allEmails.filter(e => e.category === 'social').length,
        promotions: allEmails.filter(e => e.category === 'promotions').length,
        spam: allEmails.filter(e => e.category === 'spam').length
      },
      byUrgency: {
        high: allEmails.filter(e => e.urgencyLevel === 'high').length,
        medium: allEmails.filter(e => e.urgencyLevel === 'medium').length,
        low: allEmails.filter(e => e.urgencyLevel === 'low').length
      },
      unread: allEmails.filter(e => !e.is_read).length
    };

    res.json(stats);
  } catch (error) {
    console.error('Error fetching stats API:', error.message);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

module.exports = router;
