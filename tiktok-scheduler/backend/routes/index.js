const express = require('express');
const router = express.Router();
const passport = require('../middleware/passport');

// Home page
router.get('/', (req, res) => {
  if (req.isAuthenticated()) {
    return res.redirect('/dashboard');
  }
  res.render('pages/index', { title: 'TikTok Scheduler' });
});

// TikTok OAuth routes
router.get('/auth/tiktok', passport.authenticate('tiktok'));

router.get('/auth/tiktok/callback',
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
