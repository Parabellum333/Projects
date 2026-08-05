const express = require('express');
const passport = require('passport');
const User = require('../models/User');

const router = express.Router();

router.get('/google',
  passport.authenticate('google', {
    scope: [
      'profile',
      'email',
      'https://www.googleapis.com/auth/youtube.readonly'
    ]
  })
);

router.get('/google/callback',
  passport.authenticate('google', { failureRedirect: '/login' }),
  async (req, res) => {
    try {
      // Check if user exists
      let user = User.findByGoogleId(req.user.google_id);

      if (!user) {
        // Create new user
        const result = User.create({
          google_id: req.user.google_id,
          email: req.user.emails[0].value,
          display_name: req.user.displayName,
          avatar_url: req.user.photos[0].value,
          access_token: req.user.access_token,
          refresh_token: req.user.refresh_token
        });
        user = User.findByGoogleId(req.user.google_id);
      } else {
        // Update tokens
        User.updateTokens(user.id, req.user.access_token, req.user.refresh_token);
      }

      req.session.userId = user.id;
      req.session.user = {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
        avatarUrl: user.avatar_url
      };

      res.redirect('/dashboard');
    } catch (error) {
      console.error('Auth callback error:', error);
      res.redirect('/login?error=authentication_failed');
    }
  }
);

router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Logout error:', err);
    }
    res.redirect('/');
  });
});

router.get('/status', (req, res) => {
  if (req.session.userId) {
    res.json({
      authenticated: true,
      user: req.session.user
    });
  } else {
    res.json({
      authenticated: false
    });
  }
});

module.exports = router;
