const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../models/database');

// Middleware to check if user is authenticated
const isAuthenticated = (req, res, next) => {
  if (req.session && req.session.userId) {
    return next();
  }
  req.flash('error', 'Trebuie să te autentifici pentru a accesa această pagină');
  res.redirect('/auth/login');
};

// GET /auth/register - Show registration form
router.get('/register', (req, res) => {
  res.render('auth/register', { 
    title: 'Înregistrare',
    error: null,
    success: null
  });
});

// POST /auth/register - Handle registration
router.post('/register', async (req, res) => {
  try {
    const { email, password, confirmPassword } = req.body;

    // Validation
    if (!email || !password) {
      return res.render('auth/register', {
        title: 'Înregistrare',
        error: 'Email și parolă sunt obligatorii',
        success: null
      });
    }

    if (password !== confirmPassword) {
      return res.render('auth/register', {
        title: 'Înregistrare',
        error: 'Parolele nu se potrivesc',
        success: null
      });
    }

    if (password.length < 6) {
      return res.render('auth/register', {
        title: 'Înregistrare',
        error: 'Parola trebuie să aibă minim 6 caractere',
        success: null
      });
    }

    // Check if user exists
    const existingUser = db.getUserByEmail(email);
    if (existingUser) {
      return res.render('auth/register', {
        title: 'Înregistrare',
        error: 'Acest email este deja înregistrat',
        success: null
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    db.createUser(email, hashedPassword);

    req.flash('success', 'Cont creat cu succes! Te poți autentifica acum.');
    res.redirect('/auth/login');
  } catch (error) {
    console.error('Registration error:', error.message);
    res.render('auth/register', {
      title: 'Înregistrare',
      error: 'A apărut o eroare la crearea contului',
      success: null
    });
  }
});

// GET /auth/login - Show login form
router.get('/login', (req, res) => {
  res.render('auth/login', { 
    title: 'Autentificare',
    error: null,
    success: null
  });
});

// POST /auth/login - Handle login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user
    const user = db.getUserByEmail(email);
    if (!user) {
      return res.render('auth/login', {
        title: 'Autentificare',
        error: 'Email sau parolă incorecte',
        success: null
      });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.render('auth/login', {
        title: 'Autentificare',
        error: 'Email sau parolă incorecte',
        success: null
      });
    }

    // Set session
    req.session.userId = user.id;
    req.session.userEmail = user.email;
    req.session.instagramUsername = user.instagram_username;

    req.flash('success', 'Bine ai revenit!');
    res.redirect('/dashboard');
  } catch (error) {
    console.error('Login error:', error.message);
    res.render('auth/login', {
      title: 'Autentificare',
      error: 'A apărut o eroare la autentificare',
      success: null
    });
  }
});

// GET /auth/logout - Handle logout
router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Logout error:', err.message);
    }
    res.redirect('/auth/login');
  });
});

// GET /auth/connect-instagram - Connect Instagram account
router.get('/connect-instagram', isAuthenticated, (req, res) => {
  // Redirect to Instagram OAuth
  const instagramOAuthUrl = `https://www.instagram.com/oauth/authorize?client_id=${process.env.INSTAGRAM_APP_ID}&redirect_uri=${encodeURIComponent(process.env.BASE_URL + '/auth/instagram/callback')}&scope=instagram_basic,instagram_content_publish,publish_to_instagram&response_type=code`;
  res.redirect(instagramOAuthUrl);
});

// GET /auth/instagram/callback - Instagram OAuth callback
router.get('/instagram/callback', isAuthenticated, async (req, res) => {
  try {
    const { code } = req.query;

    if (!code) {
      req.flash('error', 'Autorizarea Instagram a eșuat');
      return res.redirect('/settings');
    }

    // Exchange code for access token
    const tokenResponse = await fetch('https://api.instagram.com/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams({
        client_id: process.env.INSTAGRAM_APP_ID,
        client_secret: process.env.INSTAGRAM_APP_SECRET,
        grant_type: 'authorization_code',
        redirect_uri: `${process.env.BASE_URL}/auth/instagram/callback`,
        code: code
      })
    });

    const tokenData = await tokenResponse.json();

    if (tokenData.error) {
      throw new Error(tokenData.error_message || 'Token exchange failed');
    }

    // Get Instagram user info
    const userResponse = await fetch(`https://graph.instagram.com/me?fields=id,username&access_token=${tokenData.access_token}`);
    const userData = await userResponse.json();

    // Update user with Instagram data
    db.updateUserInstagramData(
      req.session.userId,
      userData.id,
      userData.username,
      tokenData.access_token,
      Math.floor(Date.now() / 1000) + (tokenData.expires_in || 5184000)
    );

    req.session.instagramUsername = userData.username;
    req.flash('success', `Contul Instagram @${userData.username} a fost conectat cu succes!`);
    res.redirect('/dashboard');
  } catch (error) {
    console.error('Instagram OAuth error:', error.message);
    req.flash('error', 'Conectarea la Instagram a eșuat');
    res.redirect('/settings');
  }
});

module.exports = router;
