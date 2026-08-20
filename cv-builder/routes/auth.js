const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const db = require('../database/init');

// Middleware pentru verificare autentificare
const isAuthenticated = (req, res, next) => {
  if (req.session && req.session.userId) {
    return next();
  }
  res.redirect('/auth/login');
};

// Pagina de login
router.get('/login', (req, res) => {
  res.render('auth/login', { error: null, success: null });
});

// Procesare login
router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.render('auth/login', { error: 'Email sau parolă invalidă', success: null });
  }

  const { email, password } = req.body;

  db.get('SELECT * FROM users WHERE email = ?', [email], async (err, user) => {
    if (err || !user) {
      return res.render('auth/login', { error: 'Email sau parolă invalidă', success: null });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.render('auth/login', { error: 'Email sau parolă invalidă', success: null });
    }

    req.session.userId = user.id;
    req.session.userEmail = user.email;
    res.redirect('/dashboard');
  });
});

// Pagina de înregistrare
router.get('/register', (req, res) => {
  res.render('auth/register', { error: null, success: null });
});

// Procesare înregistrare
router.post('/register', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('confirmPassword').custom((value, { req }) => {
    if (value !== req.body.password) {
      throw new Error('Parolele nu se potrivesc');
    }
    return true;
  })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.render('auth/register', { error: errors.array()[0].msg, success: null });
  }

  const { email, password } = req.body;

  // Verifică dacă userul există deja
  db.get('SELECT * FROM users WHERE email = ?', [email], async (err, user) => {
    if (user) {
      return res.render('auth/register', { error: 'Emailul este deja înregistrat', success: null });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    db.run(
      'INSERT INTO users (email, password) VALUES (?, ?)',
      [email, hashedPassword],
      function(err) {
        if (err) {
          return res.render('auth/register', { error: 'Eroare la înregistrare', success: null });
        }
        res.render('auth/register', { error: null, success: 'Cont creat cu succes! Te poți autentifica acum.' });
      }
    );
  });
});

// Logout
router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Eroare la logout:', err);
    }
    res.redirect('/');
  });
});

module.exports = router;
