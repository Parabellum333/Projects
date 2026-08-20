const express = require('express');
const router = express.Router();
const { beginAuth, handleCallback, logout } = require('../middleware/auth');

/**
 * GET /auth - Start OAuth flow
 */
router.get('/', (req, res) => {
  const shop = req.query.shop;
  if (!shop) {
    return res.render('pages/install', {
      title: 'Install App',
      error: null
    });
  }
  
  // Redirect to begin auth
  beginAuth(req, res);
});

/**
 * GET /auth/callback - OAuth callback
 */
router.get('/callback', handleCallback);

/**
 * POST /auth/logout - Logout
 */
router.post('/logout', logout);

module.exports = router;
