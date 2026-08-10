const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const User = require('../models/User');
const Email = require('../models/Email');
const GmailService = require('../services/GmailService');
const OpenAIService = require('../services/OpenAIService');

// Dashboard - Main inbox view
router.get('/dashboard', requireAuth, async (req, res) => {
  try {
    const user = User.findById(req.session.userId);
    
    if (!user) {
      return res.redirect('/auth/logout');
    }

    const gmailService = new GmailService(user.access_token, user.refresh_token);
    
    // Fetch and process emails from Gmail
    const emails = await gmailService.fetchEmails(50);
    await gmailService.processAndStoreEmails(user.id, emails);

    // Get all emails from database
    const allEmails = Email.findAllByUser(user.id);
    
    // Prioritize emails
    const prioritizedEmails = await OpenAIService.prioritizeEmails(allEmails);

    // Calculate statistics
    const stats = {
      total: allEmails.length,
      urgent: allEmails.filter(e => e.category === 'urgent' || e.urgencyLevel === 'high').length,
      social: allEmails.filter(e => e.category === 'social').length,
      promotions: allEmails.filter(e => e.category === 'promotions').length,
      spam: allEmails.filter(e => e.category === 'spam').length,
      unread: allEmails.filter(e => !e.is_read).length
    };

    res.render('pages/dashboard', {
      user: req.session.user,
      emails: prioritizedEmails,
      stats,
      title: 'Dashboard'
    });
  } catch (error) {
    console.error('Error loading dashboard:', error.message);
    res.render('pages/error', {
      message: 'Error loading dashboard',
      error: error.message,
      title: 'Error'
    });
  }
});

// View emails by category
router.get('/inbox/:category?', requireAuth, async (req, res) => {
  try {
    const user = User.findById(req.session.userId);
    const category = req.params.category || 'all';
    
    let emails;
    if (category === 'all') {
      emails = Email.findAllByUser(user.id, { limit: 100 });
    } else {
      emails = Email.findAllByUser(user.id, { category, limit: 100 });
    }

    // Prioritize emails
    const prioritizedEmails = await OpenAIService.prioritizeEmails(emails);

    res.render('pages/inbox', {
      user: req.session.user,
      emails: prioritizedEmails,
      currentCategory: category,
      title: `Inbox - ${category.charAt(0).toUpperCase() + category.slice(1)}`
    });
  } catch (error) {
    console.error('Error loading inbox:', error.message);
    res.render('pages/error', {
      message: 'Error loading inbox',
      error: error.message,
      title: 'Error'
    });
  }
});

// View single email
router.get('/email/:id', requireAuth, async (req, res) => {
  try {
    const user = User.findById(req.session.userId);
    const email = Email.findById(req.params.id);

    if (!email || email.user_id !== user.id) {
      return res.status(404).render('pages/error', {
        message: 'Email not found',
        title: 'Error'
      });
    }

    // Mark as read
    Email.markAsRead(email.id);

    // Generate auto-response if urgent
    let autoResponse = null;
    if (email.urgencyLevel === 'high' || email.category === 'urgent') {
      const gmailService = new GmailService(user.access_token, user.refresh_token);
      autoResponse = await gmailService.generateAutoResponse(email);
    }

    res.render('pages/email-detail', {
      user: req.session.user,
      email,
      autoResponse,
      title: email.subject || 'Email Details'
    });
  } catch (error) {
    console.error('Error loading email:', error.message);
    res.render('pages/error', {
      message: 'Error loading email',
      error: error.message,
      title: 'Error'
    });
  }
});

// Send automated response
router.post('/email/:id/respond', requireAuth, async (req, res) => {
  try {
    const user = User.findById(req.session.userId);
    const email = Email.findById(req.params.id);

    if (!email || email.user_id !== user.id) {
      return res.status(404).json({ error: 'Email not found' });
    }

    const { responseText } = req.body;

    if (!responseText) {
      return res.status(400).json({ error: 'Response text is required' });
    }

    const gmailService = new GmailService(user.access_token, user.refresh_token);
    
    // Extract email address from sender string
    const senderEmail = email.sender.match(/<(.+)>/) ? email.sender.match(/<(.+)>/)[1] : email.sender;

    await gmailService.sendEmail(senderEmail, `Re: ${email.subject}`, responseText);

    res.json({ success: true, message: 'Response sent successfully' });
  } catch (error) {
    console.error('Error sending response:', error.message);
    res.status(500).json({ error: 'Failed to send response' });
  }
});

// Refresh inbox
router.post('/refresh', requireAuth, async (req, res) => {
  try {
    const user = User.findById(req.session.userId);
    const gmailService = new GmailService(user.access_token, user.refresh_token);
    
    const emails = await gmailService.fetchEmails(50);
    await gmailService.processAndStoreEmails(user.id, emails);

    res.json({ success: true, message: 'Inbox refreshed successfully' });
  } catch (error) {
    console.error('Error refreshing inbox:', error.message);
    res.status(500).json({ error: 'Failed to refresh inbox' });
  }
});

module.exports = router;
