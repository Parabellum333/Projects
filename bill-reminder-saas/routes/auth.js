const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../config/database');
const stripeService = require('../services/stripeService');

// Middleware to check if user is authenticated
function isAuthenticated(req, res, next) {
  if (req.session && req.session.userId) {
    return next();
  }
  res.redirect('/auth/login');
}

// GET /auth/register - Show registration form
router.get('/register', (req, res) => {
  res.render('auth/register', { error: null, success: null });
});

// POST /auth/register - Handle registration
router.post('/register', async (req, res) => {
  const { email, password, name } = req.body;

  try {
    // Check if user exists
    const existingUser = await new Promise((resolve, reject) => {
      db.get('SELECT * FROM users WHERE email = ?', [email], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    if (existingUser) {
      return res.render('auth/register', { 
        error: 'Email already registered', 
        success: null 
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    await new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO users (email, password, name) VALUES (?, ?, ?)',
        [email, hashedPassword, name],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this.lastID });
        }
      );
    });

    res.redirect('/auth/login?registered=true');
  } catch (error) {
    console.error('Registration error:', error);
    res.render('auth/register', { 
      error: 'Registration failed. Please try again.', 
      success: null 
    });
  }
});

// GET /auth/login - Show login form
router.get('/login', (req, res) => {
  const registered = req.query.registered === 'true';
  res.render('auth/login', { 
    error: null, 
    success: registered ? 'Account created successfully! Please log in.' : null 
  });
});

// POST /auth/login - Handle login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await new Promise((resolve, reject) => {
      db.get('SELECT * FROM users WHERE email = ?', [email], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    if (!user) {
      return res.render('auth/login', { 
        error: 'Invalid email or password', 
        success: null 
      });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    
    if (!validPassword) {
      return res.render('auth/login', { 
        error: 'Invalid email or password', 
        success: null 
      });
    }

    // Set session
    req.session.userId = user.id;
    req.session.userEmail = user.email;
    req.session.userName = user.name;

    res.redirect('/dashboard');
  } catch (error) {
    console.error('Login error:', error);
    res.render('auth/login', { 
      error: 'Login failed. Please try again.', 
      success: null 
    });
  }
});

// GET /auth/logout - Handle logout
router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Logout error:', err);
    }
    res.redirect('/auth/login');
  });
});

// GET /auth/subscribe - Subscribe to premium
router.get('/subscribe', isAuthenticated, async (req, res) => {
  try {
    const user = await getUserById(req.session.userId);
    
    if (!user.stripe_customer_id) {
      const result = await stripeService.createCustomer(user.email, user.name);
      if (result.success) {
        await new Promise((resolve, reject) => {
          db.run(
            'UPDATE users SET stripe_customer_id = ? WHERE id = ?',
            [result.customer.id, req.session.userId],
            (err) => err ? reject(err) : resolve()
          );
        });
      }
    }

    const updatedUser = await getUserById(req.session.userId);
    const paymentLink = await stripeService.createPaymentLink(
      10,
      'USD',
      updatedUser.stripe_customer_id,
      null,
      'Bill Reminder SaaS - Monthly Subscription ($10/month)'
    );

    if (paymentLink.success) {
      res.redirect(paymentLink.url);
    } else {
      res.render('pricing', { error: 'Failed to create payment link' });
    }
  } catch (error) {
    console.error('Subscribe error:', error);
    res.render('pricing', { error: 'Subscription failed' });
  }
});

// GET /auth/pricing - Show pricing page
router.get('/pricing', (req, res) => {
  res.render('pricing', { error: null });
});

function getUserById(userId) {
  return new Promise((resolve, reject) => {
    db.get('SELECT * FROM users WHERE id = ?', [userId], (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

module.exports = router;
