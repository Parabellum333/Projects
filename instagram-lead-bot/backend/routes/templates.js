const express = require('express');
const router = express.Router();
const leadService = require('../services/leadService');

/**
 * GET /api/templates - Get all DM templates
 */
router.get('/', (req, res) => {
  try {
    const templates = leadService.getDMTemplates();
    res.json({ success: true, data: templates });
  } catch (error) {
    console.error('Error fetching templates:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PUT /api/templates/:id - Update a template
 */
router.put('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { name, template, isDefault } = req.body;

    if (!name || !template) {
      return res.status(400).json({ success: false, error: 'Name and template are required' });
    }

    const updated = leadService.updateDMTemplate(id, name, template, isDefault ? 1 : 0);

    if (updated) {
      res.json({ success: true, message: 'Template updated successfully' });
    } else {
      res.status(500).json({ success: false, error: 'Failed to update template' });
    }
  } catch (error) {
    console.error('Error updating template:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
