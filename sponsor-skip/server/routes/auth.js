const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const db = require('../database');

// Simple session storage (in production, use proper sessions)
const sessions = new Map();

// Middleware to check if user is admin
const requireAdmin = (req, res, next) => {
  const sessionId = req.headers['x-session-id'];
  const user = sessions.get(sessionId);

  if (!user || !user.isAdmin) {
    return res.status(401).json({ error: 'Unauthorized - Admin access required' });
  }

  req.user = user;
  next();
};

// POST /api/auth/login - Login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
    
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const validPassword = await bcrypt.compare(password, user.passwordHash);
    
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Create session
    const sessionId = Math.random().toString(36).substring(2);
    sessions.set(sessionId, {
      id: user.id,
      username: user.username,
      isAdmin: user.isAdmin
    });

    res.json({
      success: true,
      message: 'Login successful',
      sessionId,
      user: {
        id: user.id,
        username: user.username,
        isAdmin: user.isAdmin
      }
    });
  } catch (error) {
    console.error('Error during login:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// POST /api/auth/logout - Logout
router.post('/logout', (req, res) => {
  const sessionId = req.headers['x-session-id'];
  
  if (sessionId) {
    sessions.delete(sessionId);
  }

  res.json({
    success: true,
    message: 'Logout successful'
  });
});

// GET /api/auth/me - Get current user
router.get('/me', (req, res) => {
  const sessionId = req.headers['x-session-id'];
  const user = sessions.get(sessionId);

  if (!user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  res.json({
    success: true,
    user
  });
});

module.exports = { router, requireAdmin };
