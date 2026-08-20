const express = require('express');
const router = express.Router();
const db = require('../database/db');
const openaiService = require('../services/openaiService');

// Dashboard home
router.get('/', (req, res) => {
  db.getDashboardStats((err, stats) => {
    if (err) {
      console.error('Error getting dashboard stats:', err);
      return res.render('dashboard', { 
        stats: {}, 
        error: 'Failed to load statistics' 
      });
    }
    
    db.getRecentScans(5, (scanErr, recentScans) => {
      if (scanErr) {
        console.error('Error getting recent scans:', scanErr);
        recentScans = [];
      }
      
      res.render('dashboard', {
        stats: stats || {},
        recentScans: recentScans || [],
        error: null,
      });
    });
  });
});

// Generate message for a lead
router.post('/generate-message', async (req, res) => {
  try {
    const { leadId } = req.body;
    
    if (!leadId) {
      return res.status(400).json({ success: false, error: 'Lead ID is required' });
    }
    
    db.getLeadById(leadId, async (err, lead) => {
      if (err || !lead) {
        return res.status(404).json({ success: false, error: 'Lead not found' });
      }
      
      const result = await openaiService.generatePersonalizedMessage(lead);
      
      if (result.success) {
        // Update lead with generated message
        db.db.run(
          'UPDATE leads SET message = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
          [result.message, leadId],
          (updateErr) => {
            if (updateErr) {
              console.error('Error updating lead:', updateErr);
            }
            res.json({
              success: true,
              message: result.message,
            });
          }
        );
      } else {
        res.status(500).json({
          success: false,
          error: result.error || 'Failed to generate message',
        });
      }
    });
  } catch (error) {
    console.error('Error in generate-message:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

module.exports = router;
