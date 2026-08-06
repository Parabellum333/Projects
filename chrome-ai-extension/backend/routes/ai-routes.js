const express = require('express');
const router = express.Router();
const aiService = require('../services/ai-service');
const logger = require('../config/logger');

// Generate summary from text
router.post('/summarize', async (req, res) => {
  try {
    const { text, maxLength } = req.body;
    
    if (!text) {
      return res.status(400).json({ error: 'Text is required' });
    }

    const summary = await aiService.generateSummary(text, maxLength);
    res.json({ summary });
  } catch (error) {
    logger.error('Error in summarize endpoint:', error);
    res.status(500).json({ error: 'Failed to generate summary' });
  }
});

// Chat with AI
router.post('/chat', async (req, res) => {
  try {
    const { messages, context } = req.body;
    
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Messages array is required' });
    }

    const response = await aiService.chatWithAI(messages, context);
    res.json({ response });
  } catch (error) {
    logger.error('Error in chat endpoint:', error);
    res.status(500).json({ error: 'Failed to process chat' });
  }
});

// Rewrite text
router.post('/rewrite', async (req, res) => {
  try {
    const { text, style } = req.body;
    
    if (!text) {
      return res.status(400).json({ error: 'Text is required' });
    }

    const rewritten = await aiService.rewriteText(text, style);
    res.json({ rewritten });
  } catch (error) {
    logger.error('Error in rewrite endpoint:', error);
    res.status(500).json({ error: 'Failed to rewrite text' });
  }
});

// Check grammar
router.post('/grammar', async (req, res) => {
  try {
    const { text } = req.body;
    
    if (!text) {
      return res.status(400).json({ error: 'Text is required' });
    }

    const result = await aiService.checkGrammar(text);
    res.json(result);
  } catch (error) {
    logger.error('Error in grammar endpoint:', error);
    res.status(500).json({ error: 'Failed to check grammar' });
  }
});

// Extract keywords
router.post('/keywords', async (req, res) => {
  try {
    const { text, maxKeywords } = req.body;
    
    if (!text) {
      return res.status(400).json({ error: 'Text is required' });
    }

    const keywords = await aiService.extractKeywords(text, maxKeywords);
    res.json({ keywords });
  } catch (error) {
    logger.error('Error in keywords endpoint:', error);
    res.status(500).json({ error: 'Failed to extract keywords' });
  }
});

// Chat with PDF content
router.post('/pdf-chat', async (req, res) => {
  try {
    const { text, question } = req.body;
    
    if (!text || !question) {
      return res.status(400).json({ error: 'Text and question are required' });
    }

    const answer = await aiService.chatWithPDF(text, question);
    res.json({ answer });
  } catch (error) {
    logger.error('Error in pdf-chat endpoint:', error);
    res.status(500).json({ error: 'Failed to process PDF chat' });
  }
});

module.exports = router;
