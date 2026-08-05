const express = require('express');
const router = express.Router();
const { db } = require('../config/database');
const { requireAuth } = require('./dashboard');

// Settings page
router.get('/', requireAuth, (req, res) => {
  const settings = db.prepare(`
    SELECT * FROM settings 
    WHERE user_id = ?
  `).all(req.session.user.id);

  // Convert to object
  const settingsObj = {};
  settings.forEach(s => {
    settingsObj[s.setting_key] = s.setting_value;
  });

  res.render('pages/settings/index', {
    title: 'Settings',
    settings: settingsObj
  });
});

// Update settings
router.post('/update', requireAuth, (req, res) => {
  try {
    const settings = req.body;
    
    for (const [key, value] of Object.entries(settings)) {
      db.prepare(`
        INSERT OR REPLACE INTO settings (user_id, setting_key, setting_value, updated_at)
        VALUES (?, ?, ?, CURRENT_TIMESTAMP)
      `).run(req.session.user.id, key, value);
    }

    req.flash('success', 'Settings updated successfully!');
    res.redirect('/settings');
  } catch (error) {
    console.error('Error updating settings:', error.message);
    req.flash('error', 'Failed to update settings');
    res.redirect('/settings');
  }
});

// DM Automation Rules
router.get('/automation', requireAuth, (req, res) => {
  const rules = db.prepare(`
    SELECT * FROM dm_automation_rules 
    WHERE user_id = ? 
    ORDER BY priority DESC
  `).all(req.session.user.id);

  res.render('pages/settings/automation', {
    title: 'DM Automation',
    rules
  });
});

// Create automation rule
router.post('/automation', requireAuth, (req, res) => {
  try {
    const { name, trigger_type, trigger_value, action_type, dm_template, priority } = req.body;
    
    db.prepare(`
      INSERT INTO dm_automation_rules (user_id, name, trigger_type, trigger_value, action_type, dm_template, priority)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      req.session.user.id,
      name,
      trigger_type,
      trigger_value,
      action_type,
      dm_template,
      priority || 0
    );

    req.flash('success', 'Automation rule created successfully!');
    res.redirect('/settings/automation');
  } catch (error) {
    console.error('Error creating automation rule:', error.message);
    req.flash('error', 'Failed to create automation rule');
    res.redirect('/settings/automation');
  }
});

// Toggle automation rule
router.put('/automation/:id/toggle', requireAuth, (req, res) => {
  try {
    const { is_active } = req.body;
    
    db.prepare(`
      UPDATE dm_automation_rules 
      SET is_active = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND user_id = ?
    `).run(is_active, req.params.id, req.session.user.id);

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete automation rule
router.delete('/automation/:id', requireAuth, (req, res) => {
  try {
    db.prepare('DELETE FROM dm_automation_rules WHERE id = ? AND user_id = ?').run(req.params.id, req.session.user.id);
    
    req.flash('success', 'Automation rule deleted successfully!');
    res.redirect('/settings/automation');
  } catch (error) {
    console.error('Error deleting automation rule:', error.message);
    req.flash('error', 'Failed to delete automation rule');
    res.redirect('/settings/automation');
  }
});

// Welcome Flow settings
router.get('/welcome-flow', requireAuth, (req, res) => {
  const flows = db.prepare(`
    SELECT * FROM welcome_flows 
    WHERE user_id = ?
  `).all(req.session.user.id);

  res.render('pages/settings/welcome-flow', {
    title: 'Welcome Flow',
    flows
  });
});

// Create welcome flow
router.post('/welcome-flow', requireAuth, (req, res) => {
  try {
    const { name, delay_minutes, message_sequence, conditions } = req.body;
    
    db.prepare(`
      INSERT INTO welcome_flows (user_id, name, delay_minutes, message_sequence, conditions)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      req.session.user.id,
      name,
      delay_minutes || 5,
      message_sequence,
      conditions
    );

    req.flash('success', 'Welcome flow created successfully!');
    res.redirect('/settings/welcome-flow');
  } catch (error) {
    console.error('Error creating welcome flow:', error.message);
    req.flash('error', 'Failed to create welcome flow');
    res.redirect('/settings/welcome-flow');
  }
});

module.exports = router;
