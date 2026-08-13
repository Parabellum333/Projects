const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const User = require('../models/User');

// Middleware de autentificare
const requireAuth = (req, res, next) => {
  if (!req.session.userId) {
    return res.redirect('/auth/login');
  }

  // Verifică abonamentul activ
  const hasSubscription = User.checkSubscription(req.session.userId);
  if (!hasSubscription && req.path !== '/subscription') {
    return res.redirect('/subscription');
  }

  next();
};

// Pagina de login
router.get('/login', (req, res) => {
  res.render('login', { error: null });
});

// Procesare login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.render('login', { error: 'Email și parolă sunt obligatorii' });
    }

    const user = User.findByEmail(email);

    if (!user) {
      return res.render('login', { error: 'Utilizator nu există' });
    }

    const validPassword = await bcrypt.compare(password, user.password);

    if (!validPassword) {
      return res.render('login', { error: 'Parolă incorectă' });
    }

    req.session.userId = user.id;
    req.session.userEmail = user.email;
    req.session.clinicName = user.clinic_name;

    res.redirect('/dashboard');
  } catch (error) {
    console.error('Eroare login:', error);
    res.render('login', { error: 'A apărut o eroare. Încercați din nou.' });
  }
});

// Pagina de înregistrare
router.get('/register', (req, res) => {
  res.render('register', { error: null, success: null });
});

// Procesare înregistrare
router.post('/register', async (req, res) => {
  try {
    const { email, password, clinicName } = req.body;

    if (!email || !password || !clinicName) {
      return res.render('register', { 
        error: 'Toate câmpurile sunt obligatorii',
        success: null 
      });
    }

    // Verifică dacă emailul există deja
    const existingUser = User.findByEmail(email);
    if (existingUser) {
      return res.render('register', { 
        error: 'Acest email este deja înregistrat',
        success: null 
      });
    }

    // Hash parolă
    const hashedPassword = await bcrypt.hash(password, 10);

    // Creează utilizator
    const result = User.create(email, hashedPassword, clinicName);

    res.render('register', { 
      error: null,
      success: 'Cont creat cu succes! Vă puteți autentifica acum.' 
    });
  } catch (error) {
    console.error('Eroare înregistrare:', error);
    res.render('register', { 
      error: 'A apărut o eroare la crearea contului',
      success: null 
    });
  }
});

// Logout
router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Eroare la logout:', err);
    }
    res.redirect('/auth/login');
  });
});

module.exports = { router, requireAuth };
