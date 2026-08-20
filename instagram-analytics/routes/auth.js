const express = require('express');
const router = express.Router();
const axios = require('axios');
const Account = require('../models/Account');
const { ensureAuthenticated } = require('../middleware/auth');

// URL-uri Instagram Graph API
const INSTAGRAM_BASE_URL = 'https://graph.facebook.com/v18.0';

// Pagină de login
router.get('/login', (req, res) => {
  res.render('login', { 
    title: 'Conectare Instagram',
    error: req.query.error || null
  });
});

// Inițiază procesul de OAuth
router.get('/instagram', (req, res) => {
  const appId = process.env.INSTAGRAM_APP_ID;
  const redirectUri = process.env.INSTAGRAM_REDIRECT_URI;
  
  if (!appId || !redirectUri) {
    return res.redirect('/login?error=Configurație invalidă. Verificați variabilele de mediu.');
  }

  const authUrl = `https://www.instagram.com/oauth/authorize?enable_fb_login=0&client_id=${appId}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=user_profile,user_media&response_type=code`;
  
  res.redirect(authUrl);
});

// Callback OAuth
router.get('/callback', async (req, res) => {
  try {
    const { code } = req.query;
    
    if (!code) {
      return res.redirect('/login?error=Cod de autorizare lipsă');
    }

    // Schimbă codul pentru access token
    const tokenResponse = await axios.post(`${INSTAGRAM_BASE_URL}/oauth/access_token`, {
      client_id: process.env.INSTAGRAM_APP_ID,
      client_secret: process.env.INSTAGRAM_APP_SECRET,
      grant_type: 'authorization_code',
      redirect_uri: process.env.INSTAGRAM_REDIRECT_URI,
      code: code
    });

    const accessToken = tokenResponse.data.access_token;

    // Obține informații despre utilizator
    const userResponse = await axios.get(`${INSTAGRAM_BASE_URL}/me`, {
      params: {
        fields: 'id,username,account_type,media_count,followers_count,follows_count,biography,website,profile_picture_url',
        access_token: accessToken
      }
    });

    const userData = userResponse.data;

    // Salvează sau actualizează contul în baza de date
    Account.upsert({
      instagram_user_id: userData.id,
      username: userData.username,
      access_token: accessToken,
      token_expires_at: null, // Token-urile Instagram nu expiră dacă sunt de tip long-lived
      profile_picture_url: userData.profile_picture_url,
      followers_count: userData.followers_count || 0,
      following_count: userData.follows_count || 0,
      media_count: userData.media_count || 0,
      website: userData.website || '',
      biography: userData.biography || ''
    }, (err, result) => {
      if (err) {
        console.error('Eroare la salvarea contului:', err);
        return res.redirect('/login?error=Eroare la salvarea contului');
      }

      // Obține ID-ul contului salvat
      Account.getByInstagramId(userData.id, (err, account) => {
        if (err || !account) {
          return res.redirect('/login?error=Eroare la obținerea contului');
        }

        // Setează session
        req.session.accountId = account.id;
        req.session.instagramId = userData.id;

        // Redirecționează către dashboard
        const returnTo = req.session.returnTo || '/dashboard';
        delete req.session.returnTo;
        res.redirect(returnTo);
      });
    });

  } catch (error) {
    console.error('Eroare OAuth:', error.response?.data || error.message);
    const errorMsg = error.response?.data?.error?.message || 'Eroare la autentificare';
    res.redirect(`/login?error=${encodeURIComponent(errorMsg)}`);
  }
});

// Logout
router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Eroare la logout:', err);
    }
    res.redirect('/');
  });
});

// Deconectare cont Instagram
router.post('/disconnect', ensureAuthenticated, (req, res) => {
  const accountId = req.session.accountId;
  
  Account.delete(accountId, (err) => {
    if (err) {
      console.error('Eroare la ștergerea contului:', err);
      return res.status(500).json({ error: 'Eroare la deconectare' });
    }
    
    req.session.destroy();
    res.json({ success: true });
  });
});

module.exports = router;
