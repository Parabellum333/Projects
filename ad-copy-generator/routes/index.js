const express = require('express');
const router = express.Router();
const db = require('../models/database');
const openaiService = require('../services/openaiService');

// GET - Home page with form
router.get('/', (req, res) => {
  const campaigns = db.prepare('SELECT * FROM campaigns ORDER BY created_at DESC').all();
  res.render('index', { 
    campaigns,
    error: null,
    success: null
  });
});

// POST - Generate ad copy
router.post('/generate', async (req, res) => {
  try {
    const { productName, targetAudience, platform } = req.body;

    if (!productName || !targetAudience || !platform) {
      return res.render('index', {
        campaigns: db.prepare('SELECT * FROM campaigns ORDER BY created_at DESC').all(),
        error: 'Please fill in all fields',
        success: null
      });
    }

    // Validate platform
    if (!['Google Ads', 'Meta'].includes(platform)) {
      return res.render('index', {
        campaigns: db.prepare('SELECT * FROM campaigns ORDER BY created_at DESC').all(),
        error: 'Invalid platform selected',
        success: null
      });
    }

    // Generate ad copy using OpenAI
    const adCopy = await openaiService.generateAdCopy(productName, targetAudience, platform);

    // Create campaign
    const campaignStmt = db.prepare(`
      INSERT INTO campaigns (product_name, target_audience, platform)
      VALUES (?, ?, ?)
    `);
    const campaignResult = campaignStmt.run(productName, targetAudience, platform);
    const campaignId = campaignResult.lastInsertRowid;

    // Insert variants and create combinations
    const variantStmt = db.prepare(`
      INSERT INTO ad_variants (campaign_id, headline, description)
      VALUES (?, ?, ?)
    `);

    const variants = [];
    
    // Create headline-description combinations
    const maxCombinations = Math.min(adCopy.headlines.length * adCopy.descriptions.length, 20);
    let combinationCount = 0;

    for (let i = 0; i < adCopy.headlines.length && combinationCount < maxCombinations; i++) {
      for (let j = 0; j < adCopy.descriptions.length && combinationCount < maxCombinations; j++) {
        const headline = adCopy.headlines[i];
        const description = adCopy.descriptions[j];
        
        variantStmt.run(campaignId, headline, description);
        combinationCount++;
      }
    }

    // Fetch the created variants
    const createdVariants = db.prepare(`
      SELECT * FROM ad_variants WHERE campaign_id = ? ORDER BY id
    `).all(campaignId);

    res.render('results', {
      campaign: {
        id: campaignId,
        product_name: productName,
        target_audience: targetAudience,
        platform: platform
      },
      variants: createdVariants,
      error: null,
      success: `Successfully generated ${createdVariants.length} ad variants!`
    });

  } catch (error) {
    console.error('Error generating ad copy:', error);
    res.render('index', {
      campaigns: db.prepare('SELECT * FROM campaigns ORDER BY created_at DESC').all(),
      error: 'Failed to generate ad copy. Please check your OpenAI API key and try again.',
      success: null
    });
  }
});

module.exports = router;
