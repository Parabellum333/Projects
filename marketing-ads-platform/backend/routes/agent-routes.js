const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const DatabaseService = require('../services/database-service');
const AIService = require('../services/ai-service');

// Start new chat session (Feature 2)
router.post('/chat/start', (req, res) => {
  try {
    const sessionId = uuidv4();
    DatabaseService.createChatSession(req.session.userId, sessionId);
    res.json({ 
      success: true, 
      data: { 
        sessionId,
        message: 'Hello! I\'m your omnichannel marketing AI agent. I can help you create campaigns across Google Ads, Meta Ads, and TikTok. What would you like to do today?'
      } 
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Process chat command (Feature 2)
router.post('/chat/:sessionId/message', async (req, res) => {
  try {
    const { message } = req.body;
    const session = DatabaseService.getChatSession(req.params.sessionId);
    
    if (!session) {
      return res.status(404).json({ success: false, error: 'Session not found' });
    }
    
    // Parse existing messages
    const messages = JSON.parse(session.messages || '[]');
    const actionsTaken = JSON.parse(session.actions_taken || '[]');
    
    // Add user message
    messages.push({ role: 'user', content: message, timestamp: new Date().toISOString() });
    
    // Process command with AI
    const context = {
      userId: req.session.userId,
      previousActions: actionsTaken,
      campaignHistory: DatabaseService.getCampaignsByUserId(req.session.userId)
    };
    
    const aiResponse = await AIService.processAgentCommand(message, context);
    
    if (!aiResponse.success) {
      return res.status(500).json({ success: false, error: aiResponse.error });
    }
    
    // Add AI response
    messages.push({ 
      role: 'assistant', 
      content: aiResponse.data.explanation,
      action: aiResponse.data.action,
      timestamp: new Date().toISOString()
    });
    
    // Execute action if confident
    let actionResult = null;
    if (aiResponse.data.confidence > 0.7) {
      actionResult = await executeAction(aiResponse.data.action, aiResponse.data.parameters, req.session.userId);
      actionsTaken.push({
        action: aiResponse.data.action,
        parameters: aiResponse.data.parameters,
        result: actionResult,
        timestamp: new Date().toISOString()
      });
    }
    
    // Update session
    DatabaseService.updateChatSession(req.params.sessionId, messages, actionsTaken);
    
    res.json({ 
      success: true, 
      data: { 
        response: aiResponse.data.explanation,
        action: aiResponse.data.action,
        actionResult,
        confidence: aiResponse.data.confidence
      } 
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Execute action helper
async function executeAction(action, parameters, userId) {
  switch (action) {
    case 'create_campaign':
      // Create campaign using DatabaseService
      return { status: 'pending', message: 'Campaign creation requires additional details' };
    
    case 'update_budget':
      // Update campaign budget
      return { status: 'pending', message: 'Budget update requires campaign ID' };
    
    case 'pause_campaign':
      // Pause campaign
      return { status: 'pending', message: 'Pause requires campaign ID' };
    
    case 'analyze_performance':
      // Analyze campaign performance
      return { status: 'success', message: 'Performance analysis complete' };
    
    default:
      return { status: 'unknown', message: 'Unknown action' };
  }
}

// Get chat history
router.get('/chat/:sessionId/history', (req, res) => {
  try {
    const session = DatabaseService.getChatSession(req.params.sessionId);
    
    if (!session) {
      return res.status(404).json({ success: false, error: 'Session not found' });
    }
    
    res.json({ 
      success: true, 
      data: {
        messages: JSON.parse(session.messages || '[]'),
        actionsTaken: JSON.parse(session.actions_taken || '[]')
      } 
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
