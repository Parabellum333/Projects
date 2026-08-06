const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const DatabaseService = require('../services/database-service');

// Register page
router.get('/register', (req, res) => {
  res.render('auth/register', { title: 'Register', error: null });
});

// Login page
router.get('/login', (req, res) => {
  res.render('auth/login', { title: 'Login', error: null });
});

// Handle registration
router.post('/register', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.render('auth/register', { title: 'Register', error: 'Email and password are required' });
    }
    
    // Check if user exists
    const existingUser = DatabaseService.getUserByEmail(email);
    if (existingUser) {
      return res.render('auth/register', { title: 'Register', error: 'Email already registered' });
    }
    
    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    
    // Create user
    const result = DatabaseService.createUser(email, passwordHash);
    
    if (result) {
      res.redirect('/login');
    } else {
      res.render('auth/register', { title: 'Register', error: 'Registration failed' });
    }
  } catch (error) {
    console.error('Registration error:', error);
    res.render('auth/register', { title: 'Register', error: 'An error occurred during registration' });
  }
});

// Handle login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.render('auth/login', { title: 'Login', error: 'Email and password are required' });
    }
    
    // Find user
    const user = DatabaseService.getUserByEmail(email);
    if (!user) {
      return res.render('auth/login', { title: 'Login', error: 'Invalid credentials' });
    }
    
    // Verify password
    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.render('auth/login', { title: 'Login', error: 'Invalid credentials' });
    }
    
    // Set session
    req.session.userId = user.id;
    req.session.userEmail = user.email;
    req.session.userRole = user.role;
    
    res.redirect('/dashboard');
  } catch (error) {
    console.error('Login error:', error);
    res.render('auth/login', { title: 'Login', error: 'An error occurred during login' });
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

module.exports = router;
