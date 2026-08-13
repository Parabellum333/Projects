const express = require('express');
const { db } = require('../config/database');
const googleCalendarService = require('../services/googleCalendarService');
const notionService = require('../services/notionService');

const router = express.Router();

// Middleware to check if user is authenticated
function isAuthenticated(req, res, next) {
  if (req.session && req.session.userId) {
    return next();
  }
  res.redirect('/login');
}

// Integrations page
router.get('/', isAuthenticated, (req, res) => {
  const userId = req.session.userId;

  // Check Google Calendar connection
  const googleToken = db.prepare('SELECT * FROM google_tokens WHERE user_id = ?').get(userId);
  const googleConnected = !!googleToken;

  // Check Notion connection
  const notionToken = db.prepare('SELECT * FROM notion_tokens WHERE user_id = ?').get(userId);
  const notionConnected = !!notionToken;

  res.render('integrations', {
    google: {
      connected: googleConnected,
      email: googleToken ? 'Conectat' : null
    },
    notion: {
      connected: notionConnected,
      workspace: notionToken ? 'Conectat' : null
    }
  });
});

// Google Calendar OAuth
router.get('/google/connect', isAuthenticated, (req, res) => {
  const userId = req.session.userId;
  const authUrl = googleCalendarService.getAuthUrl(userId);
  res.redirect(authUrl);
});

// Google Calendar OAuth callback
router.get('/google/callback', isAuthenticated, async (req, res) => {
  try {
    const { code, state } = req.query;
    const userId = req.session.userId;

    // Verify state matches user ID
    if (parseInt(state) !== userId) {
      return res.redirect('/dashboard/integrations?error=invalid_state');
    }

    const tokens = await googleCalendarService.getTokens(code);
    await googleCalendarService.setCredentials(userId, tokens);

    res.redirect('/dashboard/integrations?success=google_connected');
  } catch (error) {
    console.error('Google OAuth error:', error);
    res.redirect('/dashboard/integrations?error=google_auth_failed');
  }
});

// Google Calendar disconnect
router.post('/google/disconnect', isAuthenticated, (req, res) => {
  try {
    const userId = req.session.userId;
    googleCalendarService.disconnect(userId);
    res.redirect('/dashboard/integrations?success=google_disconnected');
  } catch (error) {
    console.error('Google disconnect error:', error);
    res.redirect('/dashboard/integrations?error=google_disconnect_failed');
  }
});

// Notion connect
router.get('/notion/connect', isAuthenticated, (req, res) => {
  // For Notion, we need to guide users to set up their integration
  res.render('notion-setup', {
    instructions: `
      Pentru a conecta Notion:
      1. Accesează https://www.notion.so/my-integrations
      2. Creează o nouă integrare (New Integration)
      3. Copiază token-ul API (Internal Integration Token)
      4. Deschide baza de date din Notion unde vrei să salvezi postările
      5. Click pe "..." → Connections → Connect to your integration
      6. Introdu token-ul mai jos
    `
  });
});

// Notion save token
router.post('/notion/connect', isAuthenticated, (req, res) => {
  try {
    const { access_token, workspace_id } = req.body;
    const userId = req.session.userId;

    if (!access_token) {
      return res.render('notion-setup', {
        error: 'Token-ul API este obligatoriu',
        instructions: ''
      });
    }

    notionService.saveToken(userId, access_token, workspace_id || null);

    res.redirect('/dashboard/integrations?success=notion_connected');
  } catch (error) {
    console.error('Notion connect error:', error);
    res.render('notion-setup', {
      error: 'A apărut o eroare la conectarea Notion',
      instructions: ''
    });
  }
});

// Notion disconnect
router.post('/notion/disconnect', isAuthenticated, (req, res) => {
  try {
    const userId = req.session.userId;
    notionService.disconnect(userId);
    res.redirect('/dashboard/integrations?success=notion_disconnected');
  } catch (error) {
    console.error('Notion disconnect error:', error);
    res.redirect('/dashboard/integrations?error=notion_disconnect_failed');
  }
});

module.exports = router;
