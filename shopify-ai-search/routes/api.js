const express = require('express');
const router = express.Router();
const productService = require('../services/productService');

// Search API endpoint
router.get('/search', (req, res) => {
  try {
    const { q, minPrice, maxPrice, available, productType, vendor, limit } = req.query;
    
    if (!q) {
      return res.status(400).json({ 
        success: false, 
        message: 'Query parameter "q" is required' 
      });
    }

    // Check for spelling corrections
    const correctedQuery = productService.correctSpelling(q);
    
    // Build filters object
    const filters = {};
    if (minPrice) filters.minPrice = minPrice;
    if (maxPrice) filters.maxPrice = maxPrice;
    if (available !== undefined) filters.available = available === 'true';
    if (productType) filters.productType = productType;
    if (vendor) filters.vendor = vendor;

    // Search products
    const results = productService.search(
      correctedQuery || q, 
      filters, 
      parseInt(limit) || 20
    );

    // Log analytics
    productService.logAnalytics(q, results.length, req.headers['x-shop-domain'] || 'unknown');

    res.json({
      success: true,
      query: q,
      correctedQuery: correctedQuery || null,
      results,
      count: results.length,
    });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// Autocomplete suggestions
router.get('/suggest', (req, res) => {
  try {
    const { q, limit } = req.query;
    
    if (!q || q.length < 2) {
      return res.json({ 
        success: true, 
        suggestions: [] 
      });
    }

    const suggestions = productService.getSuggestions(q, parseInt(limit) || 10);
    
    res.json({
      success: true,
      suggestions,
    });
  } catch (error) {
    console.error('Suggest error:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// Spell check endpoint
router.get('/spell-check', (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q) {
      return res.status(400).json({ 
        success: false, 
        message: 'Query parameter "q" is required' 
      });
    }

    const corrected = productService.correctSpelling(q);
    
    res.json({
      success: true,
      original: q,
      corrected: corrected,
      hasCorrection: corrected !== null,
    });
  } catch (error) {
    console.error('Spell check error:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// Get filter options
router.get('/filters', (req, res) => {
  try {
    const productTypes = productService.getProductTypes();
    const vendors = productService.getVendors();
    
    res.json({
      success: true,
      productTypes,
      vendors,
    });
  } catch (error) {
    console.error('Filters error:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});

module.exports = router;
