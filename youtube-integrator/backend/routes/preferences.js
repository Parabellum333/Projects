const express = require('express');
const User = require('../models/User');

const router = express.Router();

const requireAuth = (req, res, next) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
};

// Get user preferences
router.get('/preferences', requireAuth, (req, res) => {
  try {
    const preferences = User.getAllPreferences(req.session.userId);
    
    // Convert to object
    const prefsObj = {};
    for (const pref of preferences) {
      prefsObj[pref.setting_key] = pref.setting_value;
    }

    res.json({
      userId: req.session.userId,
      preferences: prefsObj
    });
  } catch (error) {
    console.error('Get preferences error:', error);
    res.status(500).json({ error: 'Failed to get preferences' });
  }
});

// Update user preference
router.put('/preferences/:key', requireAuth, async (req, res) => {
  try {
    const { key } = req.params;
    const { value } = req.body;

    User.setPreference(req.session.userId, key, JSON.stringify(value));

    res.json({
      success: true,
      key,
      value
    });
  } catch (error) {
    console.error('Update preference error:', error);
    res.status(500).json({ error: 'Failed to update preference' });
  }
});

// Get all settings for extension
router.get('/settings', requireAuth, (req, res) => {
  try {
    const preferences = User.getAllPreferences(req.session.userId);
    
    const settings = {
      enableSponsorBlock: true,
      enableDeArrow: false,
      enableShortsKiller: false,
      enableAutoScroll: false,
      enableDFTube: false,
      autoScrollInterval: 5,
      sponsorCategories: ['sponsor', 'selfpromo', 'interaction'],
      videoQuality: 'auto',
      playbackSpeed: 1.0,
      volumeBoost: false
    };

    // Override with user preferences
    for (const pref of preferences) {
      if (settings.hasOwnProperty(pref.setting_key)) {
        try {
          settings[pref.setting_key] = JSON.parse(pref.setting_value);
        } catch (e) {
          settings[pref.setting_key] = pref.setting_value;
        }
      }
    }

    res.json(settings);
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({ error: 'Failed to get settings' });
  }
});

// Update settings
router.put('/settings', requireAuth, async (req, res) => {
  try {
    const settings = req.body;

    for (const [key, value] of Object.entries(settings)) {
      User.setPreference(req.session.userId, key, JSON.stringify(value));
    }

    res.json({
      success: true,
      message: 'Settings updated successfully'
    });
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

module.exports = router;
