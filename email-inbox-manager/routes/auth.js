const express = require('express');
const router = express.Router();
const { google } = require('googleapis');
const config = require('../config');
const User = require('../models/User');
const GmailService = require('../services/GmailService');

const oauth2Client = new google.auth.OAuth2(
  config.google.clientId,
  config.google.clientSecret,
  config.google.redirectUri
);

// Initiate Google OAuth
router.get('/google', (req, res) => {
  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: config.google.scopes,
    prompt: 'consent'
  });
  res.redirect(authUrl);
});

// OAuth callback
router.get('/google/callback', async (req, res) => {
  try {
    const { code } = req.query;

    if (!code) {
      return res.status(400).send('Authorization code not found');
    }

    const { tokens } = await oauth2Client.getToken(code);
    
    // Set credentials to get user info
    oauth2Client.setCredentials(tokens);

    // Get user email
    const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
    const userInfo = await oauth2.userinfo.get();
    const email = userInfo.data.email;
    const googleId = userInfo.data.id;

    // Check if user exists
    let user = User.findByGoogleId(googleId);

    if (!user) {
      // Create new user
      const result = User.create({
        googleId,
        email,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        tokenExpiry: tokens.expiry_date
      });
      user = User.findByGoogleId(googleId);
    } else {
      // Update tokens
      User.saveTokens(googleId, tokens.access_token, tokens.refresh_token, tokens.expiry_date);
    }

    // Set session
    req.session.userId = user.id;
    req.session.user = {
      id: user.id,
      email: user.email,
      googleId: user.google_id
    };

    res.redirect('/dashboard');
  } catch (error) {
    console.error('Error during OAuth callback:', error.message);
    res.status(500).send('Authentication failed');
  }
});

// Logout
router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Error destroying session:', err);
    }
    res.redirect('/');
  });
});

module.exports = router;
