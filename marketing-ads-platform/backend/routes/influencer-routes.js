const express = require('express');
const router = express.Router();
const DatabaseService = require('../services/database-service');
const AIService = require('../services/ai-service');

// Get all influencers
router.get('/', (req, res) => {
  try {
    const influencers = DatabaseService.getInfluencersByUserId(req.session.userId);
    res.json({ success: true, data: influencers });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Discover influencers (Feature 5)
router.post('/discover', async (req, res) => {
  try {
    const { niche, platform, criteria } = req.body;
    
    if (!niche || !platform) {
      return res.status(400).json({ success: false, error: 'Niche and platform are required' });
    }
    
    // Discover influencers using AI
    const result = await AIService.discoverInfluencers(niche, platform, criteria || {});
    
    if (!result.success) {
      return res.status(500).json({ success: false, error: result.error });
    }
    
    res.json({ success: true, data: result.data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Add influencer manually
router.post('/', (req, res) => {
  try {
    const { platform, username, fullName, followersCount, engagementRate, niche, contactEmail } = req.body;
    
    if (!platform || !username) {
      return res.status(400).json({ success: false, error: 'Platform and username are required' });
    }
    
    const result = DatabaseService.createInfluencer(req.session.userId, {
      platform,
      username,
      fullName,
      followersCount,
      engagementRate,
      niche,
      contactEmail
    });
    
    res.status(201).json({ 
      success: true, 
      data: { id: result.lastInsertRowid, ...req.body } 
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Generate outreach message (Feature 5)
router.post('/:id/outreach', async (req, res) => {
  try {
    const influencer = DatabaseService.getInfluencersByUserId(req.session.userId)
      .find(i => i.id == req.params.id);
    
    if (!influencer) {
      return res.status(404).json({ success: false, error: 'Influencer not found' });
    }
    
    const { brandInfo, campaignDetails } = req.body;
    
    if (!brandInfo || !campaignDetails) {
      return res.status(400).json({ success: false, error: 'Brand info and campaign details are required' });
    }
    
    // Generate personalized outreach message
    const result = await AIService.generateOutreachMessage(influencer, brandInfo, campaignDetails);
    
    if (!result.success) {
      return res.status(500).json({ success: false, error: result.error });
    }
    
    res.json({ success: true, data: result.data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update outreach status
router.put('/:id/outreach', (req, res) => {
  try {
    const { status, notes } = req.body;
    
    if (!status) {
      return res.status(400).json({ success: false, error: 'Status is required' });
    }
    
    DatabaseService.updateInfluencerOutreach(req.params.id, status, notes);
    
    res.json({ success: true, message: 'Outreach status updated' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
