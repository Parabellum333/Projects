const express = require('express');
const router = express.Router();

// Pagină principală
router.get('/', (req, res) => {
  if (req.session && req.session.accountId) {
    return res.redirect('/dashboard');
  }
  res.render('index', { title: 'Instagram Analytics' });
});

module.exports = router;
