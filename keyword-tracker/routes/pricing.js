const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const User = require('../models/User');

router.get('/', auth, (req, res) => {
  const user = User.findById(req.session.userId);
  res.render('pricing', {
    user,
    success: req.session.success,
    error: req.session.error
  });
  
  req.session.success = null;
  req.session.error = null;
});

router.post('/subscribe', auth, async (req, res) => {
  try {
    const now = new Date();
    const startDate = now.toISOString();
    const endDate = new Date(now.setMonth(now.getMonth() + 1)).toISOString();

    User.updateSubscription(
      req.session.userId,
      'active',
      startDate,
      endDate
    );

    req.session.success = 'Abonament activat cu succes!';
    res.redirect('/dashboard');
  } catch (error) {
    console.error('Subscribe error:', error);
    req.session.error = 'A apărut o eroare la activarea abonamentului';
    res.redirect('/pricing');
  }
});

module.exports = router;
