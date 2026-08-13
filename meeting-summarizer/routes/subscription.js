const express = require('express');
const router = express.Router();
const User = require('../models/User');

// Middleware to check authentication
const isAuthenticated = (req, res, next) => {
  if (req.session && req.session.userId) {
    return next();
  }
  res.redirect('/login');
};

// GET / - Show pricing page
router.get('/', (req, res) => {
  res.render('pricing', {
    user: req.session?.user || null
  });
});

// POST /subscribe - Handle subscription (mock implementation)
router.post('/subscribe', isAuthenticated, async (req, res) => {
  try {
    const userId = req.session.userId;
    
    // In a real application, you would integrate with Stripe or another payment processor
    // For this demo, we'll simulate a successful subscription
    
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + 1); // 1 month from now
    
    // Update user subscription status
    User.updateSubscriptionStatus(userId, 'active', endDate.toISOString());
    
    // Update session
    req.session.user.subscriptionStatus = 'active';
    
    res.json({
      success: true,
      message: 'Abonament activat cu succes! Ai acum acces la toate funcționalitățile.'
    });

  } catch (error) {
    console.error('Subscription error:', error);
    res.status(500).json({ error: 'A apărut o eroare la procesarea abonamentului' });
  }
});

// GET /status - Check subscription status
router.get('/status', isAuthenticated, async (req, res) => {
  try {
    const user = User.findById(req.session.userId);
    
    const hasActiveSubscription = User.hasActiveSubscription(req.session.userId);
    
    res.json({
      hasActiveSubscription,
      subscriptionStatus: user?.subscription_status || 'free',
      subscriptionEndDate: user?.subscription_end_date || null
    });

  } catch (error) {
    console.error('Subscription status error:', error);
    res.status(500).json({ error: 'A apărut o eroare la verificarea abonamentului' });
  }
});

module.exports = router;
