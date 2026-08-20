const express = require('express');
const router = express.Router();
const db = require('../database/db');
const openaiService = require('../services/openaiService');

// List all leads
router.get('/', (req, res) => {
  const searchQuery = req.query.search || '';
  
  if (searchQuery) {
    db.searchLeads(searchQuery, (err, leads) => {
      if (err) {
        console.error('Error searching leads:', err);
        return res.render('leads/index', {
          leads: [],
          searchQuery: '',
          error: 'Failed to search leads',
        });
      }
      
      res.render('leads/index', {
        leads: leads || [],
        searchQuery: searchQuery,
        error: null,
      });
    });
  } else {
    db.getAllLeads((err, leads) => {
      if (err) {
        console.error('Error getting leads:', err);
        return res.render('leads/index', {
          leads: [],
          searchQuery: '',
          error: 'Failed to load leads',
        });
      }
      
      res.render('leads/index', {
        leads: leads || [],
        searchQuery: '',
        error: null,
      });
    });
  }
});

// Add new lead form
router.get('/new', (req, res) => {
  res.render('leads/form', {
    lead: {},
    error: null,
    action: 'Create',
  });
});

// Create new lead
router.post('/', async (req, res) => {
  try {
    const { name, company, position, email, phone, linkedin_url, twitter_handle, website, source } = req.body;
    
    const leadData = {
      name,
      company,
      position,
      email,
      phone,
      linkedin_url,
      twitter_handle,
      website,
      source: source || 'manual',
      message: '',
    };
    
    // Generate personalized message using OpenAI
    const aiResult = await openaiService.generatePersonalizedMessage(leadData);
    if (aiResult.success) {
      leadData.message = aiResult.message;
    }
    
    db.addLead(leadData, (err, id) => {
      if (err) {
        console.error('Error adding lead:', err);
        return res.render('leads/form', {
          lead: leadData,
          error: 'Failed to create lead',
          action: 'Create',
        });
      }
      
      res.redirect('/leads');
    });
  } catch (error) {
    console.error('Error creating lead:', error);
    res.render('leads/form', {
      lead: req.body,
      error: 'An unexpected error occurred',
      action: 'Create',
    });
  }
});

// View lead details
router.get('/:id', (req, res) => {
  const { id } = req.params;
  
  db.getLeadById(id, (err, lead) => {
    if (err || !lead) {
      return res.redirect('/leads');
    }
    
    res.render('leads/show', {
      lead: lead,
      error: null,
    });
  });
});

// Edit lead form
router.get('/:id/edit', (req, res) => {
  const { id } = req.params;
  
  db.getLeadById(id, (err, lead) => {
    if (err || !lead) {
      return res.redirect('/leads');
    }
    
    res.render('leads/form', {
      lead: lead,
      error: null,
      action: 'Edit',
    });
  });
});

// Update lead
router.put('/:id', (req, res) => {
  const { id } = req.params;
  const { name, company, position, email, phone, linkedin_url, twitter_handle, website, status } = req.body;
  
  const sql = `
    UPDATE leads 
    SET name = ?, company = ?, position = ?, email = ?, phone = ?, 
        linkedin_url = ?, twitter_handle = ?, website = ?, status = ?,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `;
  
  db.db.run(sql, [
    name, company, position, email, phone, 
    linkedin_url, twitter_handle, website, status, 
    id
  ], (err) => {
    if (err) {
      console.error('Error updating lead:', err);
      return res.redirect(`/leads/${id}/edit?error=1`);
    }
    
    res.redirect(`/leads/${id}`);
  });
});

// Delete lead
router.delete('/:id', (req, res) => {
  const { id } = req.params;
  
  db.deleteLead(id, (err) => {
    if (err) {
      console.error('Error deleting lead:', err);
      return res.status(500).json({ success: false, error: 'Failed to delete lead' });
    }
    
    res.json({ success: true });
  });
});

// Update lead status
router.post('/:id/status', (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  
  db.updateLeadStatus(id, status, (err) => {
    if (err) {
      console.error('Error updating status:', err);
      return res.status(500).json({ success: false, error: 'Failed to update status' });
    }
    
    res.json({ success: true });
  });
});

// Regenerate message for a lead
router.post('/:id/regenerate-message', async (req, res) => {
  try {
    const { id } = req.params;
    
    db.getLeadById(id, async (err, lead) => {
      if (err || !lead) {
        return res.status(404).json({ success: false, error: 'Lead not found' });
      }
      
      const result = await openaiService.generatePersonalizedMessage(lead);
      
      if (result.success) {
        db.db.run(
          'UPDATE leads SET message = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
          [result.message, id],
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
    console.error('Error regenerating message:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

module.exports = router;
