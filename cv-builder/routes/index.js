const express = require('express');
const router = express.Router();

// Middleware pentru verificare autentificare
const isAuthenticated = (req, res, next) => {
  if (req.session && req.session.userId) {
    return next();
  }
  res.redirect('/auth/login');
};

// Pagina principală (landing)
router.get('/', (req, res) => {
  if (req.session && req.session.userId) {
    return res.redirect('/dashboard');
  }
  res.render('index');
});

// Despre
router.get('/about', (req, res) => {
  res.render('about');
});

module.exports = router;
