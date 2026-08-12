const express = require('express');
const EmailGenerator = require('../services/EmailGenerator');
const EmailDatabase = require('../models/EmailDatabase');

const router = express.Router();
const emailGenerator = new EmailGenerator();
const db = new EmailDatabase();

// Generate email variants
router.post('/generate', async (req, res) => {
  try {
    const { subject, points, recipient } = req.body;

    // Validate input
    emailGenerator.validateInput(subject, points);

    // Generate variants
    const variants = await emailGenerator.generateVariants(subject, points, recipient);

    // Save to database
    db.saveEmail({
      subject,
      points,
      recipient: recipient || null,
      variants
    });

    res.json({
      success: true,
      variants,
      message: 'Emailuri generate cu succes'
    });

  } catch (error) {
    console.error('Error generating email:', error);
    
    if (error.message.includes('obligatoriu') || error.message.includes('prea lung')) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    if (error.message.includes('API key')) {
      return res.status(503).json({
        success: false,
        message: 'Configurația OpenAI nu este validă. Verificați API Key-ul.'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Eroare la generarea emailului: ' + error.message
    });
  }
});

// Get history
router.get('/history', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;

    const history = db.getHistory(limit, offset);

    res.json({
      success: true,
      data: history,
      count: history.length
    });

  } catch (error) {
    console.error('Error getting history:', error);
    res.status(500).json({
      success: false,
      message: 'Eroare la preluarea istoricului'
    });
  }
});

// Get single email by ID
router.get('/history/:id', (req, res) => {
  try {
    const email = db.getEmailById(req.params.id);

    if (!email) {
      return res.status(404).json({
        success: false,
        message: 'Emailul nu a fost găsit'
      });
    }

    res.json({
      success: true,
      data: email
    });

  } catch (error) {
    console.error('Error getting email:', error);
    res.status(500).json({
      success: false,
      message: 'Eroare la preluarea emailului'
    });
  }
});

// Search emails
router.get('/search', (req, res) => {
  try {
    const query = req.query.q;

    if (!query || query.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Termenul de căutare este obligatoriu'
      });
    }

    const results = db.searchEmails(query.trim());

    res.json({
      success: true,
      data: results,
      count: results.length
    });

  } catch (error) {
    console.error('Error searching emails:', error);
    res.status(500).json({
      success: false,
      message: 'Eroare la căutare'
    });
  }
});

// Delete email
router.delete('/history/:id', (req, res) => {
  try {
    const result = db.deleteEmail(req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({
        success: false,
        message: 'Emailul nu a fost găsit'
      });
    }

    res.json({
      success: true,
      message: 'Email șters cu succes'
    });

  } catch (error) {
    console.error('Error deleting email:', error);
    res.status(500).json({
      success: false,
      message: 'Eroare la ștergerea emailului'
    });
  }
});

// Clear all history
router.delete('/history', (req, res) => {
  try {
    db.clearHistory();

    res.json({
      success: true,
      message: 'Istoricul a fost șters complet'
    });

  } catch (error) {
    console.error('Error clearing history:', error);
    res.status(500).json({
      success: false,
      message: 'Eroare la ștergerea istoricului'
    });
  }
});

module.exports = router;
