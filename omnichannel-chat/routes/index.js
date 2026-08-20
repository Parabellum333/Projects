const express = require('express');
const router = express.Router();
const campaignService = require('../services/campaignService');

// GET - Dashboard page
router.get('/', async (req, res) => {
  try {
    const commands = await campaignService.getCommandHistory(20);
    const campaigns = await campaignService.getCampaigns();
    
    res.render('dashboard', {
      title: 'Dashboard - Omnichannel Campaigns',
      commands,
      campaigns
    });
  } catch (error) {
    console.error('Error loading dashboard:', error);
    res.render('dashboard', {
      title: 'Dashboard - Omnichannel Campaigns',
      commands: [],
      campaigns: [],
      error: 'Eroare la încărcarea dashboard-ului'
    });
  }
});

// GET - Chat page
router.get('/chat', async (req, res) => {
  try {
    const messages = await campaignService.getChatMessages(50);
    res.render('chat', {
      title: 'Chat - Omnichannel Campaigns',
      messages
    });
  } catch (error) {
    console.error('Error loading chat:', error);
    res.render('chat', {
      title: 'Chat - Omnichannel Campaigns',
      messages: [],
      error: 'Eroare la încărcarea chat-ului'
    });
  }
});

// POST - Send message via chat
router.post('/chat/send', async (req, res) => {
  try {
    const { message } = req.body;
    
    if (!message || message.trim() === '') {
      return res.status(400).json({ success: false, error: 'Mesajul nu poate fi gol' });
    }

    // Save user message
    await campaignService.saveChatMessage('user', message);

    // Process command
    const result = await campaignService.processCommand(message);

    if (result.success) {
      // Save AI response
      await campaignService.saveChatMessage('assistant', result.response);

      res.json({
        success: true,
        response: result.response,
        interpretation: result.interpretation,
        timestamp: result.timestamp
      });
    } else {
      res.status(500).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    console.error('Error processing message:', error);
    res.status(500).json({
      success: false,
      error: 'Eroare la procesarea mesajului'
    });
  }
});

// GET - API endpoint for command history
router.get('/api/commands', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const commands = await campaignService.getCommandHistory(limit);
    res.json({ success: true, data: commands });
  } catch (error) {
    console.error('Error fetching commands:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET - API endpoint for campaigns
router.get('/api/campaigns', async (req, res) => {
  try {
    const platform = req.query.platform || null;
    const campaigns = await campaignService.getCampaigns(platform);
    res.json({ success: true, data: campaigns });
  } catch (error) {
    console.error('Error fetching campaigns:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST - Create new campaign manually
router.post('/api/campaigns', async (req, res) => {
  try {
    const { name, platform, budget, status } = req.body;
    
    if (!name || !platform) {
      return res.status(400).json({ 
        success: false, 
        error: 'Numele și platforma sunt obligatorii' 
      });
    }

    const campaign = await campaignService.saveCampaign({
      name,
      platform,
      budget: budget || 0,
      status: status || 'active'
    });

    res.json({ success: true, data: campaign });
  } catch (error) {
    console.error('Error creating campaign:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
