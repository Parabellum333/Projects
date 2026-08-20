const express = require('express');
const router = express.Router();
const db = require('../database/db');
const websiteScannerService = require('../services/websiteScannerService');
const openaiService = require('../services/openaiService');

// Website scanner page
router.get('/website', (req, res) => {
  res.render('scanners/website', {
    url: '',
    result: null,
    error: null,
  });
});

// Website scanning action
router.post('/website', async (req, res) => {
  try {
    const { url } = req.body;
    
    if (!url) {
      return res.render('scanners/website', {
        url: '',
        result: null,
        error: 'Please enter a website URL',
      });
    }
    
    // Ensure URL has protocol
    let scanUrl = url;
    if (!scanUrl.startsWith('http://') && !scanUrl.startsWith('https://')) {
      scanUrl = 'https://' + scanUrl;
    }
    
    const result = await websiteScannerService.scanWebsite(scanUrl);
    
    // Record scan
    db.addScan({
      source: 'website',
      query: scanUrl,
      results_count: result.success ? 1 : 0,
      status: result.success ? 'completed' : 'failed',
    }, (err) => {
      if (err) console.error('Error recording scan:', err);
    });
    
    if (result.success) {
      res.render('scanners/website', {
        url: scanUrl,
        result: result.data,
        error: null,
      });
    } else {
      res.render('scanners/website', {
        url: scanUrl,
        result: null,
        error: result.error || 'Failed to scan website',
      });
    }
  } catch (error) {
    console.error('Error in website scan:', error);
    res.render('scanners/website', {
      url: req.body.url || '',
      result: null,
      error: 'An unexpected error occurred',
    });
  }
});

module.exports = router;
