const express = require('express');
const router = express.Router();
const leadService = require('../services/leadService');

/**
 * GET /api/leads - Get all leads with optional filters
 */
router.get('/', (req, res) => {
  try {
    const { status, keyword, dateFrom, dateTo, limit } = req.query;
    
    const filters = {
      status: status || undefined,
      keyword: keyword || undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      limit: limit ? parseInt(limit) : undefined
    };

    const leads = leadService.getLeads(filters);
    res.json({ success: true, data: leads });
  } catch (error) {
    console.error('Error fetching leads:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/leads/statistics - Get lead statistics
 */
router.get('/statistics', (req, res) => {
  try {
    const stats = leadService.getStatistics();
    res.json({ success: true, data: stats });
  } catch (error) {
    console.error('Error fetching statistics:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/leads/export/csv - Export leads to CSV
 */
router.get('/export/csv', (req, res) => {
  try {
    const { headers, rows } = leadService.exportToCSV();
    
    // Create CSV content
    let csvContent = headers.join(',') + '\n';
    rows.forEach(row => {
      csvContent += row.join(',') + '\n';
    });

    // Set headers for download
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=leads_${Date.now()}.csv`);
    res.send(csvContent);
  } catch (error) {
    console.error('Error exporting CSV:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PUT /api/leads/:id/status - Update lead status
 */
router.put('/:id/status', (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ success: false, error: 'Status is required' });
    }

    const updated = leadService.updateLeadStatus(id, status);
    
    if (updated) {
      res.json({ success: true, message: 'Lead status updated' });
    } else {
      res.status(500).json({ success: false, error: 'Failed to update status' });
    }
  } catch (error) {
    console.error('Error updating lead status:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/leads/:id - Delete a lead
 */
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const db = require('../models/database');
    
    db.prepare('DELETE FROM leads WHERE id = ?').run(id);
    res.json({ success: true, message: 'Lead deleted' });
  } catch (error) {
    console.error('Error deleting lead:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
