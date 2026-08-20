const express = require('express');
const router = express.Router();
const Database = require('../models/database');
const OpenAIService = require('../services/openai');

const openAIService = new OpenAIService();

/**
 * POST /api/summarize
 * Generează un rezumat pentru conținutul unei întâlniri
 */
router.post('/', async (req, res) => {
  try {
    const { content } = req.body;

    if (!content) {
      return res.status(400).json({ 
        success: false, 
        error: 'Content is required' 
      });
    }

    console.log('Generating summary for content:', JSON.stringify(content, null, 2).substring(0, 500) + '...');

    // Generează rezumatul folosind OpenAI
    let summary;
    try {
      summary = await openAIService.generateMeetingSummary(content);
    } catch (openaiError) {
      console.warn('OpenAI failed, using fallback:', openaiError.message);
      summary = openAIService.generateBasicSummary(content);
    }

    // Adaugă metadata
    summary.timestamp = new Date().toISOString();
    summary.meetingTabs = content.meetingTabs || [];
    summary.rawContent = content;

    // Salvează în baza de date
    try {
      const db = Database.getInstance();
      const summaryId = db.saveSummary(summary);
      summary.id = summaryId;

      // Salvează și sarcinile de acțiune separat
      if (summary.actionItems && summary.actionItems.length > 0) {
        db.saveActionItems(summary.actionItems, summaryId);
      }

      // Salvează tab-urile
      if (summary.meetingTabs && Array.isArray(summary.meetingTabs)) {
        summary.meetingTabs.forEach(tab => {
          db.saveMeetingTab(tab, summaryId);
        });
      }

      console.log(`Summary saved with ID: ${summaryId}`);
    } catch (dbError) {
      console.error('Error saving to database:', dbError.message);
      // Continuăm chiar dacă salvarea eșuează
    }

    res.json({ 
      success: true, 
      summary,
      message: 'Summary generated successfully'
    });
  } catch (error) {
    console.error('Error generating summary:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message || 'Failed to generate summary' 
    });
  }
});

/**
 * POST /api/summarize/quick
 * Generează un rezumat rapid fără salvare în DB
 */
router.post('/quick', async (req, res) => {
  try {
    const { content } = req.body;

    if (!content) {
      return res.status(400).json({ 
        success: false, 
        error: 'Content is required' 
      });
    }

    const summary = await openAIService.generateMeetingSummary(content);
    summary.timestamp = new Date().toISOString();

    res.json({ 
      success: true, 
      summary 
    });
  } catch (error) {
    console.error('Error generating quick summary:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

/**
 * POST /api/summarize/action-items
 * Extrage doar sarcinile de acțiune din text
 */
router.post('/action-items', async (req, res) => {
  try {
    const { text } = req.body;

    if (!text) {
      return res.status(400).json({ 
        success: false, 
        error: 'Text is required' 
      });
    }

    const actionItems = await openAIService.extractActionItems(text);

    res.json({ 
      success: true, 
      actionItems 
    });
  } catch (error) {
    console.error('Error extracting action items:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

module.exports = router;
