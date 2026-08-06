const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const db = require('../models/database');
const User = require('../models/User');
const TikTokAPI = require('../utils/tiktokApi');

// Initialize TikTok API
const tiktokAPI = new TikTokAPI(
    process.env.TIKTOK_CLIENT_KEY || 'demo_key',
    process.env.TIKTOK_CLIENT_SECRET || 'demo_secret'
);

// Set database for models
User.setDatabase(db.getDb());

// Initiate OAuth flow
router.get('/tiktok', (req, res) => {
    const state = crypto.randomBytes(16).toString('hex');
    req.session.oauthState = state;
    
    const redirectUri = process.env.TIKTOK_REDIRECT_URI || 'http://localhost:3000/auth/tiktok/callback';
    const authUrl = tiktokAPI.getAuthorizationUrl(redirectUri, state);
    
    res.redirect(authUrl);
});

// OAuth callback
router.get('/tiktok/callback', async (req, res) => {
    try {
        const { code, state } = req.query;
        
        // Verify state
        if (state !== req.session.oauthState) {
            return res.status(400).render('error', { error: 'Invalid state parameter' });
        }
        
        delete req.session.oauthState;
        
        // Exchange code for token
        const redirectUri = process.env.TIKTOK_REDIRECT_URI || 'http://localhost:3000/auth/tiktok/callback';
        const tokenData = await tiktokAPI.getAccessToken(code, redirectUri);
        
        // Get user profile
        const userProfile = await tiktokAPI.getUserProfile(tokenData.accessToken);
        
        // Create or update user in database
        const userData = {
            tiktokUserId: userProfile.open_id,
            username: userProfile.username,
            displayName: userProfile.display_name,
            avatarUrl: userProfile.avatar_url,
            accessToken: tokenData.accessToken,
            refreshToken: tokenData.refreshToken,
            tokenExpiresAt: tokenData.tokenExpiresAt
        };
        
        const user = await User.create(userData);
        
        // Store user in session
        req.session.user = {
            id: user.id,
            tiktokUserId: user.tiktok_user_id,
            username: user.username,
            displayName: user.display_name,
            avatarUrl: user.avatar_url,
            accessToken: tokenData.accessToken,
            refreshToken: tokenData.refreshToken,
            tokenExpiresAt: tokenData.tokenExpiresAt
        };
        
        res.redirect('/dashboard');
    } catch (error) {
        console.error('OAuth error:', error);
        res.status(500).render('error', { error: error.message || 'Authentication failed' });
    }
});

// Logout
router.get('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error('Logout error:', err);
        }
        res.redirect('/');
    });
});

module.exports = router;
