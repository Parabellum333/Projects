const express = require('express');
const router = express.Router();
const User = require('../models/User');

// Pagina de abonament
router.get('/', (req, res) => {
  const hasSubscription = User.checkSubscription(req.session.userId);
  res.render('subscription', { hasSubscription });
});

// Activare abonament (simulat - în producție s-ar integra cu Stripe/PayPal)
router.post('/activate', (req, res) => {
  try {
    const startDate = new Date();
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + 1); // Abonament pe 1 lună

    User.activateSubscription(
      req.session.userId,
      startDate.toISOString(),
      endDate.toISOString()
    );

    res.redirect('/dashboard');
  } catch (error) {
    console.error('Eroare la activarea abonamentului:', error);
    res.status(500).send('Eroare la activarea abonamentului');
  }
});

module.exports = router;
