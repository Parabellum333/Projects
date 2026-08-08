const express = require('express');
const router = express.Router();
const InstagramService = require('../services/instagram');

// GET /webhook - Verify webhook subscription (Facebook/Instagram)
router.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  const verifyToken = process.env.WEBHOOK_VERIFY_TOKEN;

  if (mode && token && challenge) {
    if (mode === 'subscribe' && token === verifyToken) {
      console.log('Webhook verified successfully');
      res.status(200).send(challenge);
    } else {
      console.log('Webhook verification failed');
      res.sendStatus(403);
    }
  } else {
    res.sendStatus(400);
  }
});

// POST /webhook - Handle webhook notifications
router.post('/webhook', async (req, res) => {
  const body = req.body;
  
  try {
    const instagramService = req.app.get('instagramService');
    const databaseService = req.app.get('databaseService');
    const botService = req.app.get('botService');

    // Process the webhook notification
    const results = await InstagramService.processWebhookNotification(
      body,
      instagramService,
      databaseService
    );

    // Auto-respond to mentions
    if (results.mentions.length > 0) {
      for (const mention of results.mentions) {
        await botService.processMention(mention);
      }
    }

    // Auto-respond to story replies
    if (results.replies.length > 0) {
      for (const reply of results.replies) {
        await botService.processStoryReply(reply);
      }
    }

    // Acknowledge receipt
    res.sendStatus(200);
  } catch (error) {
    console.error('Error handling webhook:', error);
    res.sendStatus(500);
  }
});

module.exports = router;
