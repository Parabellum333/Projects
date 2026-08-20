const express = require('express');
const router = express.Router();
const Influencer = require('../models/Influencer');
const OutreachMessage = require('../models/OutreachMessage');
const OpenAIService = require('../services/OpenAIService');

const openaiService = new OpenAIService();

// View all outreach messages
router.get('/', async (req, res) => {
  try {
    const messages = OutreachMessage.findAll(50);
    res.render('outreach/index', {
      title: 'Outreach Messages',
      messages
    });
  } catch (error) {
    console.error('Error loading outreach messages:', error);
    res.render('outreach/index', {
      title: 'Outreach Messages',
      messages: [],
      error: 'Failed to load messages'
    });
  }
});

// Get single message (for modal)
router.get('/:id', async (req, res) => {
  try {
    const message = OutreachMessage.findById(req.params.id);
    
    if (!message) {
      return res.status(404).json({ success: false, error: 'Message not found' });
    }

    res.json({ success: true, message });
  } catch (error) {
    console.error('Error fetching message:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Generate outreach message for an influencer
router.post('/generate', async (req, res) => {
  try {
    const { influencerId, campaignDetails } = req.body;
    
    const influencer = Influencer.findById(influencerId);
    
    if (!influencer) {
      return res.status(404).json({ 
        success: false, 
        error: 'Influencer not found' 
      });
    }

    const message = await openaiService.generateOutreachMessage(influencer, campaignDetails);

    res.json({
      success: true,
      message
    });
  } catch (error) {
    console.error('Error generating message:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Save outreach message
router.post('/save', async (req, res) => {
  try {
    const { influencerId, message } = req.body;

    const savedMessage = OutreachMessage.create({
      influencer_id: influencerId,
      message,
      status: 'draft'
    });

    res.json({
      success: true,
      message: savedMessage
    });
  } catch (error) {
    console.error('Error saving message:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Update message status
router.put('/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const updatedMessage = OutreachMessage.updateStatus(req.params.id, status);

    res.json({
      success: true,
      message: updatedMessage
    });
  } catch (error) {
    console.error('Error updating status:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Delete message
router.delete('/:id', async (req, res) => {
  try {
    OutreachMessage.delete(req.params.id);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting message:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
