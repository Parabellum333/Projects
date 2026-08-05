const express = require('express');
const router = express.Router();
const passport = require('passport');

// Initiate TikTok OAuth
router.get('/tiktok', (req, res, next) => {
  passport.authenticate('tiktok', {
    scope: ['user.info.basic', 'video.list', 'video.upload', 'shop.product']
  })(req, res, next);
});

// TikTok OAuth callback
router.get('/tiktok/callback',
  passport.authenticate('tiktok', { failureRedirect: '/' }),
  (req, res) => {
    res.redirect('/dashboard');
  }
);

// Logout
router.get('/logout', (req, res, next) => {
  req.logout((err) => {
    if (err) {
      return next(err);
    }
    res.redirect('/');
  });
});

module.exports = router;
