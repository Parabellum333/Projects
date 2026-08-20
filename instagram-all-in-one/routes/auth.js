const express = require('express');
const router = express.Router();
const axios = require('axios');
const { db } = require('../config/database');
const InstagramService = require('../services/instagramService');

// Instagram OAuth redirect
router.get('/instagram', (req, res) => {
  const authUrl = `https://www.instagram.com/oauth/authorize?client_id=${process.env.INSTAGRAM_APP_ID}&redirect_uri=${encodeURIComponent(process.env.INSTAGRAM_REDIRECT_URI)}&scope=user_profile,user_media,instagram_basic,instagram_manage_insights,pages_show_list,pages_read_engagement&response_type=code`;
  res.redirect(authUrl);
});

// Instagram OAuth callback
router.get('/instagram/callback', async (req, res) => {
  try {
    const { code } = req.query;
    
    if (!code) {
      req.flash('error', 'Authorization failed');
      return res.redirect('/');
    }

    // Exchange code for access token
    const tokenResponse = await axios.post(
      'https://api.instagram.com/oauth/access_token',
      {
        client_id: process.env.INSTAGRAM_APP_ID,
        client_secret: process.env.INSTAGRAM_APP_SECRET,
        grant_type: 'authorization_code',
        redirect_uri: process.env.INSTAGRAM_REDIRECT_URI,
        code: code
      },
      {
        headers: { 'Content-Type': 'application/json' }
      }
    );

    const { access_token, user_id } = tokenResponse.data;

    // Get long-lived token
    const longLivedTokenResponse = await axios.get(
      `https://graph.instagram.com/access_token`,
      {
        params: {
          grant_type: 'ig_exchange_token',
          client_secret: process.env.INSTAGRAM_APP_SECRET,
          access_token: access_token
        }
      }
    );

    const longLivedToken = longLivedTokenResponse.data.access_token;

    // Get user profile
    const instagramService = new InstagramService(longLivedToken);
    const userProfile = await instagramService.getUserProfile(user_id);

    // Save or update user in database
    const existingUser = db.prepare('SELECT * FROM users WHERE instagram_id = ?').get(user_id);

    if (existingUser) {
      db.prepare(`
        UPDATE users 
        SET username = ?, full_name = ?, profile_picture_url = ?, 
            access_token = ?, token_expires_at = ?, updated_at = CURRENT_TIMESTAMP
        WHERE instagram_id = ?
      `).run(
        userProfile.username,
        userProfile.name,
        userProfile.profile_picture_url,
        longLivedToken,
        new Date(Date.now() + 5184000000).toISOString(), // 60 days
        user_id
      );
    } else {
      db.prepare(`
        INSERT INTO users (instagram_id, username, full_name, profile_picture_url, access_token, token_expires_at, is_business_account)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        user_id,
        userProfile.username,
        userProfile.name,
        userProfile.profile_picture_url,
        longLivedToken,
        new Date(Date.now() + 5184000000).toISOString(),
        userProfile.account_type === 'BUSINESS' ? 1 : 0
      );
    }

    // Store user in session
    req.session.user = {
      id: existingUser ? existingUser.id : db.prepare('SELECT last_insert_rowid() as id').get().id,
      instagram_id: user_id,
      username: userProfile.username,
      name: userProfile.name,
      profile_picture_url: userProfile.profile_picture_url,
      access_token: longLivedToken
    };

    req.flash('success', 'Successfully connected to Instagram!');
    res.redirect('/dashboard');
  } catch (error) {
    console.error('Instagram OAuth Error:', error.response?.data || error.message);
    req.flash('error', 'Failed to connect to Instagram');
    res.redirect('/');
  }
});

// Logout
router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      req.flash('error', 'Logout failed');
    } else {
      req.flash('success', 'Successfully logged out');
    }
    res.redirect('/');
  });
});

module.exports = router;
