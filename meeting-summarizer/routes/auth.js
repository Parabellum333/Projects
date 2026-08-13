const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const User = require('../models/User');

// Middleware to check if user is authenticated
const isAuthenticated = (req, res, next) => {
  if (req.session && req.session.userId) {
    return next();
  }
  res.redirect('/login');
};

// GET /register - Show registration form
router.get('/register', (req, res) => {
  res.render('register', { 
    error: null,
    success: null
  });
});

// POST /register - Handle registration
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, confirmPassword } = req.body;

    // Validation
    if (!name || !email || !password) {
      return res.render('register', { 
        error: 'Toate câmpurile sunt obligatorii',
        success: null
      });
    }

    if (password !== confirmPassword) {
      return res.render('register', { 
        error: 'Parolele nu se potrivesc',
        success: null
      });
    }

    if (password.length < 6) {
      return res.render('register', { 
        error: 'Parola trebuie să aibă minim 6 caractere',
        success: null
      });
    }

    // Check if user already exists
    const existingUser = User.findByEmail(email);
    if (existingUser) {
      return res.render('register', { 
        error: 'Acest email este deja înregistrat',
        success: null
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    User.create(email, hashedPassword, name);

    res.render('register', { 
      error: null,
      success: 'Cont creat cu succes! Te poți autentifica acum.'
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.render('register', { 
      error: 'A apărut o eroare la înregistrare. Încearcă din nou.',
      success: null
    });
  }
});

// GET /login - Show login form
router.get('/login', (req, res) => {
  res.render('login', { 
    error: null,
    success: null
  });
});

// POST /login - Handle login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.render('login', { 
        error: 'Email și parolă sunt obligatorii',
        success: null
      });
    }

    // Find user
    const user = User.findByEmail(email);
    if (!user) {
      return res.render('login', { 
        error: 'Email sau parolă incorecte',
        success: null
      });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.render('login', { 
        error: 'Email sau parolă incorecte',
        success: null
      });
    }

    // Set session
    req.session.userId = user.id;
    req.session.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      subscriptionStatus: user.subscription_status
    };

    res.redirect('/dashboard');

  } catch (error) {
    console.error('Login error:', error);
    res.render('login', { 
      error: 'A apărut o eroare la autentificare. Încearcă din nou.',
      success: null
    });
  }
});

// GET /logout - Handle logout
router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Logout error:', err);
    }
    res.redirect('/');
  });
});

module.exports = router;
