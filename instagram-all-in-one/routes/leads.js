const express = require('express');
const router = express.Router();
const { db } = require('../config/database');
const InstagramService = require('../services/instagramService');
const AIService = require('../services/aiService');
const { requireAuth } = require('./dashboard');

// Leads list
router.get('/', requireAuth, (req, res) => {
  const leads = db.prepare(`
    SELECT * FROM leads 
    WHERE user_id = ? 
    ORDER BY created_at DESC
  `).all(req.session.user.id);

  res.render('pages/leads/index', {
    title: 'Leads',
    leads
  });
});

// Lead details
router.get('/:id', requireAuth, (req, res) => {
  const lead = db.prepare('SELECT * FROM leads WHERE id = ? AND user_id = ?').get(req.params.id, req.session.user.id);
  
  if (!lead) {
    req.flash('error', 'Lead not found');
    return res.redirect('/leads');
  }

  res.render('pages/leads/show', {
    title: 'Lead Details',
    lead
  });
});

// Update lead status
router.put('/:id/status', requireAuth, (req, res) => {
  try {
    const { status, notes } = req.body;
    
    db.prepare(`
      UPDATE leads 
      SET status = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND user_id = ?
    `).run(status, notes, req.params.id, req.session.user.id);

    req.flash('success', 'Lead updated successfully!');
    res.redirect('/leads');
  } catch (error) {
    console.error('Error updating lead:', error.message);
    req.flash('error', 'Failed to update lead');
    res.redirect(`/leads/${req.params.id}`);
  }
});

// Send DM to lead
router.post('/:id/send-dm', requireAuth, async (req, res) => {
  try {
    const lead = db.prepare('SELECT * FROM leads WHERE id = ? AND user_id = ?').get(req.params.id, req.session.user.id);
    
    if (!lead) {
      req.flash('error', 'Lead not found');
      return res.redirect('/leads');
    }

    const instagramService = new InstagramService(req.session.user.access_token);
    await instagramService.sendDirectMessage(lead.instagram_user_id, req.body.message);

    db.prepare(`
      UPDATE leads 
      SET dm_sent = 1, dm_content = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(req.body.message, req.params.id);

    req.flash('success', 'DM sent successfully!');
    res.redirect('/leads');
  } catch (error) {
    console.error('Error sending DM:', error.message);
    req.flash('error', 'Failed to send DM');
    res.redirect(`/leads/${req.params.id}`);
  }
});

module.exports = router;
