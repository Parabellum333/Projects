const express = require('express');
const router = express.Router();
const DatabaseService = require('../services/database-service');
const AIService = require('../services/ai-service');

// Get scheduled content
router.get('/schedule', (req, res) => {
  try {
    const content = DatabaseService.getScheduledContentByUserId(req.session.userId);
    res.json({ success: true, data: content });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Schedule content (Feature 9)
router.post('/schedule', async (req, res) => {
  try {
    const { brandId, platform, contentType, content, mediaUrls, scheduledTime } = req.body;
    
    if (!platform || !contentType || !scheduledTime) {
      return res.status(400).json({ success: false, error: 'Platform, content type, and scheduled time are required' });
    }
    
    // Generate content if not provided
    let finalContent = content;
    if (!content && req.body.topic) {
      const brand = brandId ? DatabaseService.getBrandById(brandId) : null;
      const brandVoice = brand ? {
        name: brand.name,
        tone: brand.voice_tone,
        guidelines: brand.brand_guidelines
      } : {};
      
      const generatedContent = await AIService.generateContentForSlot(contentType, req.body.topic, brandVoice);
      if (generatedContent.success) {
        finalContent = generatedContent.data.content;
      }
    }
    
    // Schedule the content
    const result = DatabaseService.scheduleContent(req.session.userId, {
      brandId,
      platform,
      contentType,
      content: finalContent,
      mediaUrls,
      scheduledTime
    });
    
    res.status(201).json({ 
      success: true, 
      data: { id: result.lastInsertRowid, ...req.body } 
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Optimize posting schedule (Feature 9)
router.post('/optimize-schedule', async (req, res) => {
  try {
    const { contentCalendar, audienceData, platform } = req.body;
    
    if (!platform) {
      return res.status(400).json({ success: false, error: 'Platform is required' });
    }
    
    // Optimize schedule using AI
    const result = await AIService.optimizePostingSchedule(contentCalendar || {}, audienceData || {}, platform);
    
    if (!result.success) {
      return res.status(500).json({ success: false, error: result.error });
    }
    
    res.json({ success: true, data: result.data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Mark content as posted
router.put('/schedule/:id/posted', (req, res) => {
  try {
    const { performanceData } = req.body;
    DatabaseService.markContentAsPosted(req.params.id, performanceData);
    res.json({ success: true, message: 'Content marked as posted' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
