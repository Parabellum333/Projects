const express = require('express');
const router = express.Router();
const DatabaseService = require('../services/database-service');
const AIService = require('../services/ai-service');

// Generate ad copy (Feature 7)
router.post('/generate', async (req, res) => {
  try {
    const { productInfo, targetAudience, platform, options } = req.body;
    
    if (!productInfo || !platform) {
      return res.status(400).json({ success: false, error: 'Product info and platform are required' });
    }
    
    // Generate ad copy variations
    const result = await AIService.generateAdCopy(productInfo, targetAudience || {}, platform, options || {});
    
    if (!result.success) {
      return res.status(500).json({ success: false, error: result.error });
    }
    
    res.json({ success: true, data: result.data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Check brand voice (Feature 3)
router.post('/check-voice', async (req, res) => {
  try {
    const { text, brandId } = req.body;
    
    if (!text) {
      return res.status(400).json({ success: false, error: 'Text is required' });
    }
    
    let brandGuidelines = {};
    if (brandId) {
      const brand = DatabaseService.getBrandById(brandId);
      if (brand) {
        brandGuidelines = {
          name: brand.name,
          voiceTone: brand.voice_tone,
          guidelines: brand.brand_guidelines,
          targetAudience: brand.target_audience
        };
      }
    }
    
    // Check brand voice alignment
    const result = await AIService.checkBrandVoice(text, brandGuidelines);
    
    if (!result.success) {
      return res.status(500).json({ success: false, error: result.error });
    }
    
    res.json({ success: true, data: result.data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Detect and humanize AI content (Feature 4)
router.post('/humanize', async (req, res) => {
  try {
    const { text } = req.body;
    
    if (!text) {
      return res.status(400).json({ success: false, error: 'Text is required' });
    }
    
    // Detect and humanize
    const result = await AIService.detectAndHumanize(text);
    
    if (!result.success) {
      return res.status(500).json({ success: false, error: result.error });
    }
    
    res.json({ success: true, data: result.data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Build creative plan (Feature 6)
router.post('/creative-plan', async (req, res) => {
  try {
    const { brandInfo, campaignGoals, targetAudience } = req.body;
    
    if (!brandInfo || !campaignGoals) {
      return res.status(400).json({ success: false, error: 'Brand info and campaign goals are required' });
    }
    
    // Build creative assembly line plan
    const result = await AIService.buildCreativePlan(brandInfo, campaignGoals, targetAudience || {});
    
    if (!result.success) {
      return res.status(500).json({ success: false, error: result.error });
    }
    
    res.json({ success: true, data: result.data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
