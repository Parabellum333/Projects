const passport = require('passport');
const OAuth2Strategy = require('passport-oauth2').Strategy;
const axios = require('axios');
const db = require('../models/database');

// TikTok OAuth configuration
passport.use('tiktok', new OAuth2Strategy({
    authorizationURL: 'https://www.tiktok.com/v2/auth/authorize/',
    tokenURL: 'https://open.tiktokapis.com/v2/oauth/token/',
    clientID: process.env.TIKTOK_CLIENT_ID,
    clientSecret: process.env.TIKTOK_CLIENT_SECRET,
    callbackURL: process.env.TIKTOK_REDIRECT_URI,
    scope: ['user.info.basic', 'video.publish', 'video.upload', 'analytics.basic']
  },
  async (accessToken, refreshToken, params, profile, done) => {
    try {
      // Get user info from TikTok API
      const userInfoResponse = await axios.get(
        'https://open.tiktokapis.com/v2/user/info/',
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          params: {
            fields: 'open_id,union_id,avatar_url,display_name,username'
          }
        }
      );

      const userData = userInfoResponse.data.data.user;
      
      // Calculate token expiration time
      const tokenExpiresAt = Date.now() + (params.expires_in * 1000);

      // Save or update user in database
      const stmt = db.prepare(`
        INSERT INTO users (tiktok_user_id, username, display_name, avatar_url, access_token, refresh_token, token_expires_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(tiktok_user_id) DO UPDATE SET
          username = excluded.username,
          display_name = excluded.display_name,
          avatar_url = excluded.avatar_url,
          access_token = excluded.access_token,
          refresh_token = excluded.refresh_token,
          token_expires_at = excluded.token_expires_at,
          updated_at = CURRENT_TIMESTAMP
      `);

      stmt.run(
        userData.open_id,
        userData.username || '',
        userData.display_name || '',
        userData.avatar_url || '',
        accessToken,
        refreshToken,
        tokenExpiresAt
      );

      return done(null, {
        id: userData.open_id,
        username: userData.username,
        displayName: userData.display_name,
        avatarUrl: userData.avatar_url
      });
    } catch (error) {
      console.error('Error during TikTok OAuth:', error.response?.data || error.message);
      return done(error);
    }
  }
));

passport.serializeUser((user, done) => {
  done(null, user);
});

passport.deserializeUser((user, done) => {
  done(null, user);
});

module.exports = passport;
