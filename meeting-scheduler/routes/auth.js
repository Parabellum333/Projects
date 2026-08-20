const express = require('express');
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const config = require('../config/config');
const User = require('../models/User');

const router = express.Router();

// Configure Google OAuth strategy
passport.use(new GoogleStrategy({
    clientID: config.google.clientId,
    clientSecret: config.google.clientSecret,
    callbackURL: config.google.callbackURL
  },
  async (accessToken, refreshToken, profile, done) => {
    try {
      // Check if user exists
      let user = await new Promise((resolve, reject) => {
        User.findByGoogleId(profile.id, (err, user) => {
          if (err) reject(err);
          resolve(user);
        });
      });

      if (user) {
        // Update tokens
        await new Promise((resolve, reject) => {
          User.updateTokens(user.id, { google_access_token: accessToken, google_refresh_token: refreshToken }, (err) => {
            if (err) reject(err);
            resolve();
          });
        });
        return done(null, user);
      }

      // Check if user exists by email
      user = await new Promise((resolve, reject) => {
        User.findByEmail(profile.emails[0].value, (err, user) => {
          if (err) reject(err);
          resolve(user);
        });
      });

      if (user) {
        // Update with Google ID and tokens
        const sql = `UPDATE users SET google_id = ?, google_access_token = ?, google_refresh_token = ? WHERE id = ?`;
        const db = require('../models/database');
        await new Promise((resolve, reject) => {
          db.run(sql, [profile.id, accessToken, refreshToken, user.id], (err) => {
            if (err) reject(err);
            resolve();
          });
        });
        return done(null, user);
      }

      // Create new user
      const userData = {
        email: profile.emails[0].value,
        name: profile.displayName,
        google_id: profile.id
      };

      user = await new Promise((resolve, reject) => {
        User.create(userData, (err, user) => {
          if (err) reject(err);
          resolve(user);
        });
      });

      // Store tokens
      await new Promise((resolve, reject) => {
        User.updateTokens(user.id, { google_access_token: accessToken, google_refresh_token: refreshToken }, (err) => {
          if (err) reject(err);
          resolve();
        });
      });

      return done(null, user);
    } catch (error) {
      return done(error, null);
    }
  }
));

// Initialize passport
router.use(passport.initialize());
router.use(passport.session());

// Serialize user
passport.serializeUser((user, done) => {
  done(null, user.id);
});

// Deserialize user
passport.deserializeUser((id, done) => {
  User.findById(id, (err, user) => {
    done(err, user);
  });
});

// Google OAuth routes
router.get('/google',
  passport.authenticate('google', { scope: ['profile', 'email', 'https://www.googleapis.com/auth/calendar'] })
);

router.get('/google/callback',
  passport.authenticate('google', { failureRedirect: '/login' }),
  (req, res) => {
    res.redirect('/dashboard');
  }
);

// Microsoft OAuth routes (placeholder - requires Azure AD setup)
router.get('/microsoft',
  (req, res) => {
    // Redirect to Microsoft login
    const microsoftAuthUrl = `https://login.microsoftonline.com/${config.azureAd.tenantId}/oauth2/v2.0/authorize?client_id=${config.azureAd.clientId}&response_type=code&redirect_uri=${encodeURIComponent(config.azureAd.redirectUri)}&scope=Calendars.ReadWrite%20User.Read%20Mail.Send&response_mode=query`;
    res.redirect(microsoftAuthUrl);
  }
);

router.get('/microsoft/callback',
  async (req, res) => {
    const { code } = req.query;
    
    try {
      // Exchange code for token
      const tokenResponse = await fetch(`https://login.microsoftonline.com/${config.azureAd.tenantId}/oauth2/v2.0/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
          client_id: config.azureAd.clientId,
          client_secret: config.azureAd.clientSecret,
          scope: 'Calendars.ReadWrite User.Read Mail.Send',
          code: code,
          redirect_uri: config.azureAd.redirectUri,
          grant_type: 'authorization_code'
        })
      });

      const tokenData = await tokenResponse.json();
      
      // Get user info
      const userInfoResponse = await fetch('https://graph.microsoft.com/v1.0/me', {
        headers: {
          'Authorization': `Bearer ${tokenData.access_token}`
        }
      });

      const userInfo = await userInfoResponse.json();

      // Find or create user
      let user = await new Promise((resolve, reject) => {
        User.findByMicrosoftId(userInfo.id, (err, user) => {
          if (err) reject(err);
          resolve(user);
        });
      });

      if (user) {
        await new Promise((resolve, reject) => {
          User.updateTokens(user.id, { microsoft_access_token: tokenData.access_token, microsoft_refresh_token: tokenData.refresh_token }, (err) => {
            if (err) reject(err);
            resolve();
          });
        });
      } else {
        user = await new Promise((resolve, reject) => {
          User.findByEmail(userInfo.mail || userInfo.userPrincipalName, (err, user) => {
            if (err) reject(err);
            resolve(user);
          });
        });

        if (user) {
          const sql = `UPDATE users SET microsoft_id = ?, microsoft_access_token = ?, microsoft_refresh_token = ? WHERE id = ?`;
          const db = require('../models/database');
          await new Promise((resolve, reject) => {
            db.run(sql, [userInfo.id, tokenData.access_token, tokenData.refresh_token, user.id], (err) => {
              if (err) reject(err);
              resolve();
            });
          });
        } else {
          const userData = {
            email: userInfo.mail || userInfo.userPrincipalName,
            name: userInfo.displayName,
            microsoft_id: userInfo.id
          };

          user = await new Promise((resolve, reject) => {
            User.create(userData, (err, user) => {
              if (err) reject(err);
              resolve(user);
            });
          });

          await new Promise((resolve, reject) => {
            User.updateTokens(user.id, { microsoft_access_token: tokenData.access_token, microsoft_refresh_token: tokenData.refresh_token }, (err) => {
              if (err) reject(err);
              resolve();
            });
          });
        }
      }

      req.login(user, (err) => {
        if (err) return res.redirect('/login');
        res.redirect('/dashboard');
      });
    } catch (error) {
      console.error('Microsoft OAuth error:', error);
      res.redirect('/login');
    }
  }
);

// Logout
router.get('/logout', (req, res) => {
  req.logout((err) => {
    if (err) return next(err);
    res.redirect('/');
  });
});

// Check authentication middleware
router.isAuthenticated = (req, res, next) => {
  if (req.isAuthenticated()) {
    return next();
  }
  res.redirect('/login');
};

module.exports = router;
