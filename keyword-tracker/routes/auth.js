const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const User = require('../models/User');

router.get('/register', (req, res) => {
  if (req.session.userId) {
    return res.redirect('/dashboard');
  }
  res.render('register', { error: null });
});

router.post('/register', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.render('register', { error: 'Email și parola sunt obligatorii' });
    }

    if (password.length < 6) {
      return res.render('register', { error: 'Parola trebuie să aibă minim 6 caractere' });
    }

    // Check if user exists
    const existingUser = User.findByEmail(email);
    if (existingUser) {
      return res.render('register', { error: 'Acest email este deja înregistrat' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Create user
    const result = User.create(email, hashedPassword);
    
    // Auto-login
    req.session.userId = result.lastInsertRowid;
    
    res.redirect('/dashboard');
  } catch (error) {
    console.error('Registration error:', error);
    res.render('register', { error: 'A apărut o eroare la înregistrare' });
  }
});

module.exports = router;
