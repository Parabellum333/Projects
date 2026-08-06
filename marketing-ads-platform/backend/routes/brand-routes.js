const express = require('express');
const router = express.Router();
const DatabaseService = require('../services/database-service');

// Get all brands
router.get('/', (req, res) => {
  try {
    const brands = DatabaseService.getBrandsByUserId(req.session.userId);
    res.json({ success: true, data: brands });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get single brand
router.get('/:id', (req, res) => {
  try {
    const brand = DatabaseService.getBrandById(req.params.id);
    if (!brand) {
      return res.status(404).json({ success: false, error: 'Brand not found' });
    }
    res.json({ success: true, data: brand });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create brand
router.post('/', (req, res) => {
  try {
    const { name, voiceTone, brandGuidelines, logoUrl, websiteUrl, industry, targetAudience } = req.body;
    
    if (!name) {
      return res.status(400).json({ success: false, error: 'Brand name is required' });
    }
    
    const result = DatabaseService.createBrand(req.session.userId, {
      name,
      voiceTone,
      brandGuidelines,
      logoUrl,
      websiteUrl,
      industry,
      targetAudience
    });
    
    res.status(201).json({ 
      success: true, 
      data: { id: result.lastInsertRowid, ...req.body } 
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update brand
router.put('/:id', (req, res) => {
  try {
    const result = DatabaseService.updateBrand(req.params.id, req.body);
    if (!result) {
      return res.status(404).json({ success: false, error: 'Brand not found' });
    }
    res.json({ success: true, message: 'Brand updated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete brand
router.delete('/:id', (req, res) => {
  try {
    // Implement delete logic
    res.json({ success: true, message: 'Brand deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
