const express = require('express');
const bcrypt = require('bcryptjs');
const { db } = require('../config/database');

const router = express.Router();

// Middleware to check if user is authenticated
function isAuthenticated(req, res, next) {
  if (req.session && req.session.userId) {
    return next();
  }
  res.redirect('/login');
}

// Register page
router.get('/register', (req, res) => {
  res.render('register', { error: null, success: null });
});

// Register handler
router.post('/register', async (req, res) => {
  try {
    const { email, password, name } = req.body;

    if (!email || !password) {
      return res.render('register', { error: 'Email și parola sunt obligatorii', success: null });
    }

    // Check if user already exists
    const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existingUser) {
      return res.render('register', { error: 'Email-ul este deja înregistrat', success: null });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const stmt = db.prepare(`
      INSERT INTO users (email, password, name, created_at)
      VALUES (?, ?, ?, CURRENT_TIMESTAMP)
    `);

    const result = stmt.run(email, hashedPassword, name || null);
    
    // Create session
    req.session.userId = result.lastInsertRowid;

    res.redirect('/dashboard');
  } catch (error) {
    console.error('Registration error:', error);
    res.render('register', { error: 'A apărut o eroare la înregistrare', success: null });
  }
});

// Login page
router.get('/login', (req, res) => {
  res.render('login', { error: null, success: null });
});

// Login handler
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.render('login', { error: 'Email și parola sunt obligatorii', success: null });
    }

    // Find user
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    
    if (!user) {
      return res.render('login', { error: 'Email sau parolă incorecte', success: null });
    }

    // Verify password
    const isValid = await bcrypt.compare(password, user.password);
    
    if (!isValid) {
      return res.render('login', { error: 'Email sau parolă incorecte', success: null });
    }

    // Create session
    req.session.userId = user.id;

    res.redirect('/dashboard');
  } catch (error) {
    console.error('Login error:', error);
    res.render('login', { error: 'A apărut o eroare la autentificare', success: null });
  }
});

// Logout
router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Logout error:', err);
    }
    res.redirect('/login');
  });
});

// Profile page
router.get('/profile', isAuthenticated, (req, res) => {
  const user = db.prepare('SELECT id, email, name, subscription_status, created_at FROM users WHERE id = ?').get(req.session.userId);
  
  if (!user) {
    return res.redirect('/login');
  }

  res.render('profile', { user, error: null, success: null });
});

// Update profile
router.post('/profile', isAuthenticated, async (req, res) => {
  try {
    const { name, password } = req.body;
    const userId = req.session.userId;

    const updates = {};
    if (name) updates.name = name;
    if (password) {
      updates.password = await bcrypt.hash(password, 10);
    }

    if (Object.keys(updates).length === 0) {
      return res.render('profile', { 
        user: db.prepare('SELECT id, email, name, subscription_status, created_at FROM users WHERE id = ?').get(userId),
        error: 'Niciun câmp de actualizat', 
        success: null 
      });
    }

    const setClause = Object.keys(updates).map(key => `${key} = ?`).join(', ');
    const values = Object.values(updates);
    values.push(userId);

    const stmt = db.prepare(`UPDATE users SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`);
    stmt.run(...values);

    const user = db.prepare('SELECT id, email, name, subscription_status, created_at FROM users WHERE id = ?').get(userId);
    res.render('profile', { user, error: null, success: 'Profilul a fost actualizat cu succes!' });
  } catch (error) {
    console.error('Profile update error:', error);
    const user = db.prepare('SELECT id, email, name, subscription_status, created_at FROM users WHERE id = ?').get(req.session.userId);
    res.render('profile', { user, error: 'A apărut o eroare la actualizarea profilului', success: null });
  }
});

module.exports = router;
